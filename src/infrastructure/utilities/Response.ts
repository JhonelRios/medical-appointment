import { APIGatewayProxyResult } from 'aws-lambda';

const headers = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*', // CORS
};

export const success = (body: any): APIGatewayProxyResult => ({
  statusCode: 200,
  headers,
  body: JSON.stringify(body),
});

export const badRequest = (body: any = { message: 'Bad Request' }): APIGatewayProxyResult => ({
  statusCode: 400,
  headers,
  body: JSON.stringify(body),
});

export const internalError = (
  body: any = { message: 'Internal Server Error' }
): APIGatewayProxyResult => ({
  statusCode: 500,
  headers,
  body: JSON.stringify(body),
});
