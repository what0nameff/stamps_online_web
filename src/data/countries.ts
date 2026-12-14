export type Region = "nordic" | "west" | "central" | "south" | "east" | "other"

export type Country = {
  iso: string
  mapId: string
  en: string
  zh: string
  region: Region
}

export const COUNTRIES: Country[] = [
  { iso: "BE", mapId: "56", en: "Belgium", zh: "比利時", region: "west" },
  { iso: "BG", mapId: "100", en: "Bulgaria", zh: "保加利亞", region: "east" },
  { iso: "CZ", mapId: "203", en: "Czechia", zh: "捷克", region: "east" },
  { iso: "DK", mapId: "208", en: "Denmark", zh: "丹麥", region: "nordic" },
  { iso: "DE", mapId: "276", en: "Germany", zh: "德國", region: "central" },
  { iso: "EE", mapId: "233", en: "Estonia", zh: "愛沙尼亞", region: "east" },
  { iso: "IE", mapId: "372", en: "Ireland", zh: "愛爾蘭", region: "west" },
  { iso: "EL", mapId: "300", en: "Greece", zh: "希臘", region: "south" },
  { iso: "ES", mapId: "724", en: "Spain", zh: "西班牙", region: "south" },
  { iso: "FR", mapId: "250", en: "France", zh: "法國", region: "west" },
  { iso: "HR", mapId: "191", en: "Croatia", zh: "克羅地亞", region: "east" },
  { iso: "IT", mapId: "380", en: "Italy", zh: "意大利", region: "south" },
  { iso: "CY", mapId: "196", en: "Cyprus", zh: "塞浦路斯", region: "south" },
  { iso: "LV", mapId: "428", en: "Latvia", zh: "拉脫維亞", region: "east" },
  { iso: "LT", mapId: "440", en: "Lithuania", zh: "立陶宛", region: "east" },
  { iso: "LU", mapId: "442", en: "Luxembourg", zh: "盧森堡", region: "west" },
  { iso: "HU", mapId: "348", en: "Hungary", zh: "匈牙利", region: "east" },
  { iso: "MT", mapId: "470", en: "Malta", zh: "馬耳他", region: "south" },
  { iso: "NL", mapId: "528", en: "Netherlands", zh: "荷蘭", region: "west" },
  { iso: "AT", mapId: "40", en: "Austria", zh: "奧地利", region: "central" },
  { iso: "PL", mapId: "616", en: "Poland", zh: "波蘭", region: "east" },
  { iso: "PT", mapId: "620", en: "Portugal", zh: "葡萄牙", region: "south" },
  { iso: "RO", mapId: "642", en: "Romania", zh: "羅馬尼亞", region: "east" },
  { iso: "SI", mapId: "705", en: "Slovenia", zh: "斯洛文尼亞", region: "east" },
  { iso: "SK", mapId: "703", en: "Slovakia", zh: "斯洛伐克", region: "east" },
  { iso: "FI", mapId: "246", en: "Finland", zh: "芬蘭", region: "nordic" },
  { iso: "SE", mapId: "752", en: "Sweden", zh: "瑞典", region: "nordic" },
  { iso: "UK", mapId: "826", en: "United Kingdom", zh: "英國", region: "west" },
  { iso: "IS", mapId: "352", en: "Iceland", zh: "冰島", region: "nordic" },
  { iso: "NO", mapId: "578", en: "Norway", zh: "挪威", region: "nordic" },
  { iso: "CH", mapId: "756", en: "Switzerland", zh: "瑞士", region: "central" },
  { iso: "MK", mapId: "807", en: "North Macedonia", zh: "北馬其頓", region: "other" },
  { iso: "RS", mapId: "688", en: "Serbia", zh: "塞爾維亞", region: "other" },
]

export const COUNTRY: Record<string, Country> = Object.fromEntries(
  COUNTRIES.map((c) => [c.iso, c]),
)

export const REGIONS: Region[] = ["nordic", "west", "central", "south", "east", "other"]
