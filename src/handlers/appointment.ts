import { APIGatewayProxyEventV2, SQSEvent } from 'aws-lambda';
import { DynamoDBAdapter } from '../infrastructure/adapters/DynamoDBAdapter';
import { SNSPublisher } from '../infrastructure/adapters/SNSPublisher';
import { AppointmentRequest, DbAppointment, CompletionEvent } from '../core/domain/Appointment';
import { v4 as uuid } from 'uuid';
import { success, badRequest, internalError } from '../infrastructure/utilities/Response';

const dynamoDb = new DynamoDBAdapter(process.env.APPOINTMENTS_TABLE!);
const snsPublisher = new SNSPublisher(process.env.APPOINTMENT_TOPIC_ARN!);

// Endpoints: Registro y Consulta
export const handler = async (event: any) => {
  console.log('[EVENT]', event);

  try {
    if (event.Records) {
      const sqsEvent = event as SQSEvent;

      return await updateStatusHandler(sqsEvent);
    }

    const httpEvent = event as APIGatewayProxyEventV2;

    const method = event.requestContext.http.method;
    const path = event.requestContext.http.path;

    if (method === 'POST') {
      return registerAppointment(event);
    }

    if (method === 'GET') {
      const insuredId = path.split('/').pop();
      if (!insuredId) return internalError();

      return getAppointments(insuredId);
    }

    return badRequest({ message: 'Ruta o método no soportado' });
  } catch (error) {
    console.error('Error en Lambda appointment:', error);
    return internalError();
  }
};

async function registerAppointment(event: any) {
  const body: AppointmentRequest = JSON.parse(event.body);

  if (
    !body.insuredId ||
    !body.scheduleId ||
    (body.countryISO !== 'PE' && body.countryISO !== 'CL')
  ) {
    return badRequest({ message: 'Datos de entrada inválidos.' });
  }

  const newId = uuid();
  const now = new Date().toISOString();

  const newAppointment: DbAppointment = {
    id: newId,
    insuredId: body.insuredId,
    scheduleId: body.scheduleId,
    countryISO: body.countryISO,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };

  // Guardar en Dynamo
  await dynamoDb.putItem(newAppointment);

  // Enviar a SNS
  await snsPublisher.publish(
    {
      ...newAppointment,
      TopicArn: process.env.APPOINTMENT_TOPIC_ARN!,
    },
    {
      countryISO: {
        DataType: 'String',
        StringValue: body.countryISO,
      },
    }
  );

  return success({
    message: 'Agendamiento está en proceso.',
    appointmentId: newId,
  });
}

async function getAppointments(insuredId: string) {
  const appointments = await dynamoDb.queryByIndex('insuredId', insuredId, 'InsuredIdIndex');
  return success({ appointments });
}

// Actualización de estado (desde EventBridge)
const updateStatusHandler = async (event: SQSEvent) => {
  for (const record of event.Records) {
    try {
      const body: CompletionEvent = JSON.parse(record.body).detail;

      // Actualiza el estado en DynamoDB
      await dynamoDb.updateStatus(body.id, 'completed');
      console.log(`Petición ${body.id} actualizada a 'completed'.`);
    } catch (error) {
      console.error('Error al procesar la conformidad de SQS:', error);
    }
  }
};
