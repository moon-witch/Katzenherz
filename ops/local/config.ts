import 'dotenv/config'
import { webConfig } from '../../src/lib/server/config'
export const local = webConfig.parse(process.env)
if (
  !/^postgres:\/\/kh:localonly@127\.0\.0\.1:55432\/kh(_test_[a-f0-9]{32})?$/.test(
    local.DATABASE_URL,
  ) ||
  local.SMTP_HOST !== '127.0.0.1' ||
  local.SMTP_PORT !== 51025 ||
  local.S3_ENDPOINT !== 'http://127.0.0.1:53900'
)
  throw Error('Use isolated compose services only')
