import { listLaunchMaterials, requireMaterialsSession } from '~/server/utils/launchMaterials'

export default defineEventHandler(async (event) => {
  requireMaterialsSession(event)
  return listLaunchMaterials()
})
