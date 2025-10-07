import {
  DynamoDBClient,
  PutItemCommand,
  QueryCommand,
  UpdateItemCommand,
} from '@aws-sdk/client-dynamodb';
import { marshall, unmarshall } from '@aws-sdk/util-dynamodb';
import { DbAppointment } from '../../core/domain/Appointment';

export class DynamoDBAdapter {
  private client: DynamoDBClient;
  private tableName: string;

  constructor(tableName: string) {
    this.client = new DynamoDBClient({});
    this.tableName = tableName;
  }

  async putItem(item: any): Promise<void> {
    const command = new PutItemCommand({
      TableName: this.tableName,
      Item: marshall(item),
    });
    await this.client.send(command);
  }

  async queryByIndex(
    keyName: string,
    keyValue: string,
    indexName: string
  ): Promise<DbAppointment[]> {
    const command = new QueryCommand({
      TableName: this.tableName,
      IndexName: indexName,
      KeyConditionExpression: '#key = :value',
      ExpressionAttributeNames: {
        '#key': keyName,
      },
      ExpressionAttributeValues: marshall({
        ':value': keyValue,
      }),
    });

    const { Items } = await this.client.send(command);
    return Items ? Items.map(item => unmarshall(item) as DbAppointment) : [];
  }

  async updateStatus(id: string, status: 'completed' | 'failed'): Promise<void> {
    const command = new UpdateItemCommand({
      TableName: this.tableName,
      Key: marshall({ id }),
      UpdateExpression: 'SET #s = :status, #u = :updatedAt',
      ExpressionAttributeNames: {
        '#s': 'status',
        '#u': 'updatedAt',
      },
      ExpressionAttributeValues: marshall({
        ':status': status,
        ':updatedAt': new Date().toISOString(),
      }),
    });
    await this.client.send(command);
  }
}
