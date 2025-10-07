import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
import { CompletionEvent } from '../../core/domain/Appointment';

export class EventBridgeAdapter {
  private client: EventBridgeClient;
  private eventBusName: string;

  constructor(eventBusName: string) {
    this.client = new EventBridgeClient({});
    this.eventBusName = eventBusName;
  }

  async sendCompletionEvent(payload: CompletionEvent): Promise<void> {
    const command = new PutEventsCommand({
      Entries: [
        {
          Source: 'custom.appointments',
          DetailType: 'appointment.completed',
          Detail: JSON.stringify(payload),
          EventBusName: this.eventBusName,
        },
      ],
    });

    await this.client.send(command);
    console.log(`Conformidad enviada a EventBridge para ID: ${payload.id}`);
  }
}
