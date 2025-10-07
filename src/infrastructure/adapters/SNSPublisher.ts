import { SNSClient, PublishCommand, MessageAttributeValue } from '@aws-sdk/client-sns';

type SNSMessageAttributes = Record<string, MessageAttributeValue>;

export class SNSPublisher {
  private client: SNSClient;
  private topicArn: string;

  constructor(topicArn: string) {
    this.client = new SNSClient({});
    this.topicArn = topicArn;
  }

  async publish(message: any, attributes: SNSMessageAttributes): Promise<void> {
    const command = new PublishCommand({
      TopicArn: this.topicArn,
      Message: JSON.stringify(message),
      MessageAttributes: attributes,
    });

    await this.client.send(command);
    const countryISO = attributes.countryISO?.StringValue || 'N/A';
    console.log(`Mensaje publicado en SNS. Filtro: ${countryISO}`);
  }
}
