import { getHealthPayload } from '../src/server/diningApi';

export function GET() {
  return Response.json(getHealthPayload());
}
