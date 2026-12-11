import pack from '../../backend/app/data/hutao_lines_2.json'
import { useLanguage } from './i18n'

export function useV2() {
  const { language } = useLanguage()
  return pack[language]
}
