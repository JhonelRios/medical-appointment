import { describe, it, expect, vi, beforeEach } from 'vitest';

const putItem = vi.fn();
const queryByIndex = vi.fn();
const updateStatus = vi.fn();
const publish = vi.fn();

vi.doMock('../../infrastructure/adapters/DynamoDBAdapter', () => ({
  DynamoDBAdapter: vi.fn().mockImplementation(() => ({
    putItem,
    queryByIndex,
    updateStatus,
  })),
}));

vi.doMock('../../infrastructure/adapters/SNSPublisher', () => ({
  SNSPublisher: vi.fn().mockImplementation(() => ({
    publish,
  })),
}));

vi.doMock('uuid', () => ({
  v4: vi.fn(() => 'mocked-uuid'),
}));

vi.doMock('../../infrastructure/utilities/Response', () => ({
  success: vi.fn(data => ({ statusCode: 200, body: JSON.stringify(data) })),
  badRequest: vi.fn(data => ({ statusCode: 400, body: JSON.stringify(data) })),
  internalError: vi.fn(() => ({ statusCode: 500 })),
}));

describe('appointmentHandler', () => {
  let handler: any;
  let success: any, badRequest: any, internalError: any;

  beforeEach(async () => {
    vi.resetModules(); // Limpia el contexto entre tests
    process.env.APPOINTMENTS_TABLE = 'mock-table';
    process.env.APPOINTMENT_TOPIC_ARN = 'mock-topic';

    // Reimportar las utilidades y el handler después de definir los mocks
    const response = await import('../../infrastructure/utilities/Response');
    success = response.success;
    badRequest = response.badRequest;
    internalError = response.internalError;

    const module = await import('../appointment');
    handler = module.handler;

    vi.clearAllMocks();
  });

  // --- POST: Register appointment ---
  it('should register an appointment successfully (POST)', async () => {
    const event = {
      requestContext: { http: { method: 'POST', path: '/appointments' } },
      body: JSON.stringify({
        insuredId: '123',
        scheduleId: '456',
        countryISO: 'PE',
      }),
    };

    const result = await handler(event);

    expect(putItem).toHaveBeenCalled();
    expect(publish).toHaveBeenCalled();
    expect(success).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Agendamiento está en proceso.',
        appointmentId: 'mocked-uuid',
      })
    );
    expect(result.statusCode).toBe(200);
  });

  it('should return badRequest for invalid input (POST)', async () => {
    const event = {
      requestContext: { http: { method: 'POST', path: '/appointments' } },
      body: JSON.stringify({
        insuredId: '123',
        scheduleId: '456',
        countryISO: 'US',
      }),
    };

    const result = await handler(event);
    expect(badRequest).toHaveBeenCalled();
    expect(result.statusCode).toBe(400);
  });

  // --- GET: Get appointments ---
  it('should get appointments successfully (GET)', async () => {
    queryByIndex.mockResolvedValue([{ id: '1' }]);

    const event = {
      requestContext: { http: { method: 'GET', path: '/appointments/123' } },
    };

    const result = await handler(event);
    expect(queryByIndex).toHaveBeenCalledWith('insuredId', '123', 'InsuredIdIndex');
    expect(success).toHaveBeenCalledWith({ appointments: [{ id: '1' }] });
    expect(result.statusCode).toBe(200);
  });

  it('should return internalError if insuredId missing (GET)', async () => {
    const event = {
      requestContext: { http: { method: 'GET', path: '/appointments/' } },
    };

    const result = await handler(event);
    expect(internalError).toHaveBeenCalled();
    expect(result.statusCode).toBe(500);
  });

  // --- SQS: Update status ---
  it('should update status from SQS event', async () => {
    const sqsEvent = {
      Records: [
        {
          body: JSON.stringify({ detail: { id: 'abc-123' } }),
        },
      ],
    };

    await handler(sqsEvent);
    expect(updateStatus).toHaveBeenCalledWith('abc-123', 'completed');
  });

  // --- Unsupported route ---
  it('should return badRequest for unsupported route', async () => {
    const event = {
      requestContext: { http: { method: 'PUT', path: '/unknown' } },
    };

    const result = await handler(event);
    expect(badRequest).toHaveBeenCalledWith({ message: 'Ruta o método no soportado' });
    expect(result.statusCode).toBe(400);
  });
});
