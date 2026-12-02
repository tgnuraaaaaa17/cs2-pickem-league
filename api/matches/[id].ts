import { handleMatchRequest } from '../_shared/matchesHandler'

export default async function handler(req: any, res: any) {
  return handleMatchRequest(req, res, process.env.PANDASCORE_TOKEN)
}
