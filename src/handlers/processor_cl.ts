import { SQSHandler } from 'aws-lambda';
import { RDSAdapter } from '../infrastructure/adapters/RDSAdapter';
import { EventBridgeAdapter } from '../infrastructure/adapters/EventBridgeAdapter';

const rdsAdapter = new RDSAdapter();
const eventBridge = new EventBridgeAdapter(process.env.APPOINTMENT_BUS_NAME!);

export const handler: SQSHandler = async event => {
  for (const record of event.Records) {
    try {
      const snsNotification = JSON.parse(record.body);
      const appointment = JSON.parse(snsNotification.Message);

      await rdsAdapter.registerAppointment(appointment, 'CL');

      await eventBridge.sendCompletionEvent({
        id: appointment.id,
        insuredId: appointment.insuredId,
        countryISO: appointment.countryISO,
      });
    } catch (error) {
      console.error('Error al procesar SQS CL:', error);
    }
  }
};
