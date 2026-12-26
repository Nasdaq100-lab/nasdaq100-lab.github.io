// Multi-source global market fetcher:
// 1) TradingView Scanner API (open-source tradingview-ta protocol: Technical Rating, RSI, returns)
// 2) Yahoo Finance (1D/1W/1M/1Y) + Google Finance fallback
// 3) BIS Policy Rates (SDMX API + Reference fallback)
// Outputs static apps/globe/market-data.json
import { writeFileSync } from 'node:fs';

const INDICES = [
  // Asia-Pacific (17)
  { iso: 'KOR', ko: '대한민국', en: 'South Korea', zh: '韩国', region: 'asia', symbol: '^KS11', tv: 'KRX:KOSPI', gf: 'KOSPI:KRX', label: 'KOSPI', exch: 'KRX', cb: 'BOK', bis: 'KR', curr: 'KRW', tz: 'Asia/Seoul', lat: 36.5, lon: 127.8, open: [9,0], close: [15,30], night: [[18,0],[5,0]] },
  { iso: 'JPN', ko: '일본', en: 'Japan', zh: '日本', region: 'asia', symbol: '^N225', tv: 'TVC:NI225', gf: 'NI225:INDEXNIKKEI', label: 'Nikkei 225', exch: 'JPX', cb: 'BOJ', bis: 'JP', curr: 'JPY', tz: 'Asia/Tokyo', lat: 36.2, lon: 138.25, open: [9,0], close: [15,30], lunch: [[11,30],[12,30]] },
  { iso: 'CHN', ko: '중국', en: 'China', zh: '中国', region: 'asia', symbol: '000001.SS', tv: 'SSE:000001', gf: '000001:SHA', label: 'SSE', exch: 'SSE', cb: 'PBoC', bis: 'CN', curr: 'CNY', tz: 'Asia/Shanghai', lat: 35.8, lon: 104.1, open: [9,30], close: [15,0], lunch: [[11,30],[13,0]] },
  { iso: 'HKG', ko: '홍콩', en: 'Hong Kong', zh: '中国香港', region: 'asia', symbol: '^HSI', tv: 'HSI:HSI', gf: 'HSI:INDEXHANGSENG', label: 'Hang Seng', exch: 'HKEX', cb: 'HKMA', bis: 'HK', curr: 'HKD', tz: 'Asia/Hong_Kong', lat: 22.28, lon: 114.16, open: [9,30], close: [16,0], lunch: [[12,0],[13,0]] },
  { iso: 'TWN', ko: '대만', en: 'Taiwan', zh: '中国台湾', region: 'asia', symbol: '^TWII', tv: 'TWSE:TAIEX', gf: 'TAIEX:TPE', label: 'TAIEX', exch: 'TWSE', cb: 'CBC', bis: 'TW', curr: 'TWD', tz: 'Asia/Taipei', lat: 23.7, lon: 121.0, open: [9,0], close: [13,30] },
  { iso: 'SGP', ko: '싱가포르', en: 'Singapore', zh: '新加坡', region: 'asia', symbol: '^STI', tv: 'SGX:STI', gf: 'STI:INDEXSI', label: 'STI', exch: 'SGX', cb: 'MAS', bis: 'SG', curr: 'SGD', tz: 'Asia/Singapore', lat: 1.35, lon: 103.82, open: [9,0], close: [17,0] },
  { iso: 'AUS', ko: '호주', en: 'Australia', zh: '澳大利亚', region: 'asia', symbol: '^AXJO', tv: 'SP:XJO', gf: 'XJO:INDEXASX', label: 'ASX 200', exch: 'ASX', cb: 'RBA', bis: 'AU', curr: 'AUD', tz: 'Australia/Sydney', lat: -25.2, lon: 133.7, open: [10,0], close: [16,0] },
  { iso: 'NZL', ko: '뉴질랜드', en: 'New Zealand', zh: '新西兰', region: 'asia', symbol: '^NZ50', tv: 'NZX:NZ50G', gf: 'NZ50G:NZE', label: 'NZX 50', exch: 'NZX', cb: 'RBNZ', bis: 'NZ', curr: 'NZD', tz: 'Pacific/Auckland', lat: -41.5, lon: 172.5, open: [10,0], close: [16,45] },
  { iso: 'IND', ko: '인도', en: 'India', zh: '印度', region: 'asia', symbol: '^NSEI', tv: 'NSE:NIFTY', gf: 'NIFTY_50:INDEXNSE', label: 'NIFTY 50', exch: 'NSE', cb: 'RBI', bis: 'IN', curr: 'INR', tz: 'Asia/Kolkata', lat: 21.1, lon: 79.0, open: [9,15], close: [15,30] },
  { iso: 'IDN', ko: '인도네시아', en: 'Indonesia', zh: '印度尼西亚', region: 'asia', symbol: '^JKSE', tv: 'IDX:COMPOSITE', gf: 'COMPOSITE:IDX', label: 'IDX', exch: 'IDX', cb: 'BI', bis: 'ID', curr: 'IDR', tz: 'Asia/Jakarta', lat: -2.5, lon: 118.0, open: [9,0], close: [16,0] },
  { iso: 'MYS', ko: '말레이시아', en: 'Malaysia', zh: '马来西亚', region: 'asia', symbol: '^KLSE', tv: 'MYX:FBMKLCI', gf: 'KLCI:INDEXKLSE', label: 'KLCI', exch: 'Bursa', cb: 'BNM', bis: 'MY', curr: 'MYR', tz: 'Asia/Kuala_Lumpur', lat: 4.2, lon: 102.0, open: [9,0], close: [17,0] },
  { iso: 'THA', ko: '태국', en: 'Thailand', zh: '泰国', region: 'asia', symbol: 'THD', tv: 'SET:SET', gf: 'SET:INDEXBKK', label: 'MSCI TH', exch: 'SET', cb: 'BOT', bis: 'TH', curr: 'THB', tz: 'Asia/Bangkok', lat: 15.8, lon: 101.0, open: [10,0], close: [16,30] },
  { iso: 'PHL', ko: '필리핀', en: 'Philippines', zh: '菲律宾', region: 'asia', symbol: 'EPHE', tv: 'PSE:PSEI', gf: 'PSEI:PSE', label: 'MSCI PH', exch: 'PSE', cb: 'BSP', bis: 'PH', curr: 'PHP', tz: 'Asia/Manila', lat: 12.8, lon: 121.8, open: [9,30], close: [15,0] },
  { iso: 'VNM', ko: '베트남', en: 'Vietnam', zh: '越南', region: 'asia', symbol: 'VNM', tv: 'HOSE:VNINDEX', gf: 'VNINDEX:HOSE', label: 'Vietnam ETF', exch: 'HOSE', cb: 'SBV', bis: 'VN', curr: 'VND', tz: 'Asia/Ho_Chi_Minh', lat: 16.0, lon: 107.8, open: [9,0], close: [14,45] },
  { iso: 'PAK', ko: '파키스탄', en: 'Pakistan', zh: '巴基斯坦', region: 'asia', symbol: 'OGDC.KA', tv: 'PSX:KSE100', gf: 'KSE100:INDEXKAR', label: 'PSX (OGDC)', exch: 'PSX', cb: 'SBP', bis: 'PK', curr: 'PKR', tz: 'Asia/Karachi', lat: 30.3, lon: 69.3, open: [9,30], close: [15,30] },
  { iso: 'KAZ', ko: '카자흐스탄', en: 'Kazakhstan', zh: '哈萨克斯坦', region: 'asia', symbol: 'KSPI', tv: 'NASDAQ:KSPI', gf: 'KSPI:NASDAQ', label: 'Kaspi (KZ)', exch: 'KASE/NASDAQ', cb: 'NBK', bis: 'KZ', curr: 'KZT', tz: 'Asia/Almaty', lat: 48.0, lon: 67.0, open: [11,30], close: [17,0] },
  { iso: 'LKA', ko: '스리랑카', en: 'Sri Lanka', zh: '斯里兰卡', region: 'asia', symbol: 'JKH-N0000.CM', tv: 'CSELK:ASI', gf: 'ASPI:INDEXCSE', label: 'CSE (JKH)', exch: 'CSE', cb: 'CBSL', bis: 'LK', curr: 'LKR', tz: 'Asia/Colombo', lat: 7.8, lon: 80.7, open: [9,30], close: [14,30] },

  // Europe (21)
  { iso: 'DEU', ko: '독일', en: 'Germany', zh: '德国', region: 'europe', symbol: '^GDAXI', tv: 'XETR:DAX', gf: 'DAX:INDEXDB', label: 'DAX 40', exch: 'Xetra', cb: 'ECB', bis: 'XM', curr: 'EUR', tz: 'Europe/Berlin', lat: 51.1, lon: 10.4, open: [9,0], close: [17,30] },
  { iso: 'GBR', ko: '영국', en: 'United Kingdom', zh: '英国', region: 'europe', symbol: '^FTSE', tv: 'FTSE:UKX', gf: 'UKX:INDEXFTSE', label: 'FTSE 100', exch: 'LSE', cb: 'BOE', bis: 'GB', curr: 'GBP', tz: 'Europe/London', lat: 54.5, lon: -2.5, open: [8,0], close: [16,30] },
  { iso: 'FRA', ko: '프랑스', en: 'France', zh: '法国', region: 'europe', symbol: '^FCHI', tv: 'EURONEXT:PX1', gf: 'PX1:INDEXEURO', label: 'CAC 40', exch: 'Euronext', cb: 'ECB', bis: 'XM', curr: 'EUR', tz: 'Europe/Paris', lat: 46.6, lon: 2.2, open: [9,0], close: [17,30] },
  { iso: 'CHE', ko: '스위스', en: 'Switzerland', zh: '瑞士', region: 'europe', symbol: '^SSMI', tv: 'SIX:SMI', gf: 'SMI:INDEXSWX', label: 'SMI', exch: 'SIX', cb: 'SNB', bis: 'CH', curr: 'CHF', tz: 'Europe/Zurich', lat: 46.8, lon: 8.2, open: [9,0], close: [17,30] },
  { iso: 'NLD', ko: '네덜란드', en: 'Netherlands', zh: '荷兰', region: 'europe', symbol: '^AEX', tv: 'EURONEXT:AEX', gf: 'AEX:INDEXEURO', label: 'AEX', exch: 'Euronext', cb: 'ECB', bis: 'XM', curr: 'EUR', tz: 'Europe/Amsterdam', lat: 52.2, lon: 5.3, open: [9,0], close: [17,30] },
  { iso: 'ESP', ko: '스페인', en: 'Spain', zh: '西班牙', region: 'europe', symbol: '^IBEX', tv: 'BME:IBC', gf: 'IBEX:INDEXBME', label: 'IBEX 35', exch: 'BME', cb: 'ECB', bis: 'XM', curr: 'EUR', tz: 'Europe/Madrid', lat: 40.4, lon: -3.7, open: [9,0], close: [17,30] },
  { iso: 'ITA', ko: '이탈리아', en: 'Italy', zh: '意大利', region: 'europe', symbol: 'FTSEMIB.MI', tv: 'MIL:FTSEMIB', gf: 'FTSEMIB:INDEXBIT', label: 'FTSE MIB', exch: 'Borsa IT', cb: 'ECB', bis: 'XM', curr: 'EUR', tz: 'Europe/Rome', lat: 42.8, lon: 12.6, open: [9,0], close: [17,30] },
  { iso: 'SWE', ko: '스웨덴', en: 'Sweden', zh: '瑞典', region: 'europe', symbol: '^OMX', tv: 'OMXSTO:OMXS30', gf: 'OMXS30:INDEXNASDAQ', label: 'OMXS30', exch: 'Nasdaq STH', cb: 'Riksbank', bis: 'SE', curr: 'SEK', tz: 'Europe/Stockholm', lat: 62.0, lon: 15.0, open: [9,0], close: [17,30] },
  { iso: 'NOR', ko: '노르웨이', en: 'Norway', zh: '挪威', region: 'europe', symbol: 'ENOR', tv: 'OSL:OSEBX', gf: 'OSEBX:INDEXOSL', label: 'MSCI NO', exch: 'Oslo Bors', cb: 'Norges Bank', bis: 'NO', curr: 'NOK', tz: 'Europe/Oslo', lat: 61.5, lon: 9.0, open: [9,0], close: [16,25] },
  { iso: 'DNK', ko: '덴마크', en: 'Denmark', zh: '丹麦', region: 'europe', symbol: '^OMXC25', tv: 'OMXCOP:OMXC25', gf: 'OMXC25:INDEXNASDAQ', label: 'OMXC25', exch: 'Nasdaq CPH', cb: 'Danmarks NB', bis: 'DK', curr: 'DKK', tz: 'Europe/Copenhagen', lat: 56.0, lon: 10.0, open: [9,0], close: [17,0] },
  { iso: 'FIN', ko: '핀란드', en: 'Finland', zh: '芬兰', region: 'europe', symbol: 'EFNL', tv: 'OMXHEX:OMXH25', gf: 'OMXH25:INDEXNASDAQ', label: 'MSCI FI', exch: 'Nasdaq HEL', cb: 'ECB', bis: 'XM', curr: 'EUR', tz: 'Europe/Helsinki', lat: 64.0, lon: 26.0, open: [10,0], close: [18,30] },
  { iso: 'POL', ko: '폴란드', en: 'Poland', zh: '波兰', region: 'europe', symbol: 'EPOL', tv: 'GPW:WIG20', gf: 'WIG20:WSE', label: 'MSCI PL', exch: 'GPW', cb: 'NBP', bis: 'PL', curr: 'PLN', tz: 'Europe/Warsaw', lat: 52.0, lon: 19.5, open: [9,0], close: [17,0] },
  { iso: 'BEL', ko: '벨기에', en: 'Belgium', zh: '比利时', region: 'europe', symbol: '^BFX', tv: 'EURONEXT:BEL20', gf: 'BEL20:INDEXEURO', label: 'BEL 20', exch: 'Euronext', cb: 'ECB', bis: 'XM', curr: 'EUR', tz: 'Europe/Brussels', lat: 50.8, lon: 4.4, open: [9,0], close: [17,30] },
  { iso: 'AUT', ko: '오스트리아', en: 'Austria', zh: '奥地利', region: 'europe', symbol: '^ATX', tv: 'VIE:ATX', gf: 'ATX:INDEXVIE', label: 'ATX', exch: 'Wiener', cb: 'ECB', bis: 'XM', curr: 'EUR', tz: 'Europe/Vienna', lat: 47.5, lon: 14.5, open: [9,0], close: [17,30] },
  { iso: 'IRL', ko: '아일랜드', en: 'Ireland', zh: '爱尔兰', region: 'europe', symbol: '^ISEQ', tv: 'EURONEXT:ISEQ', gf: 'ISEQ:INDEXEURO', label: 'ISEQ', exch: 'Euronext', cb: 'ECB', bis: 'XM', curr: 'EUR', tz: 'Europe/Dublin', lat: 53.3, lon: -8.0, open: [8,0], close: [16,30] },
  { iso: 'PRT', ko: '포르투갈', en: 'Portugal', zh: '葡萄牙', region: 'europe', symbol: 'PSI20.LS', tv: 'EURONEXT:PSI', gf: 'PSI20:INDEXEURO', label: 'PSI 20', exch: 'Euronext LIS', cb: 'ECB', bis: 'XM', curr: 'EUR', tz: 'Europe/Lisbon', lat: 39.5, lon: -8.0, open: [8,0], close: [16,30] },
  { iso: 'GRC', ko: '그리스', en: 'Greece', zh: '希腊', region: 'europe', symbol: 'GREK', tv: 'ATHEX:GD', gf: 'GD:INDEXATH', label: 'MSCI GR', exch: 'ATHEX', cb: 'ECB', bis: 'XM', curr: 'EUR', tz: 'Europe/Athens', lat: 39.0, lon: 22.0, open: [10,30], close: [17,20] },
  { iso: 'CZE', ko: '체코', en: 'Czechia', zh: '捷克', region: 'europe', symbol: 'CEZ.PR', tv: 'PSECZ:PX', gf: 'PX:INDEXPRA', label: 'PSE (CEZ)', exch: 'PSE', cb: 'CNB', bis: 'CZ', curr: 'CZK', tz: 'Europe/Prague', lat: 49.8, lon: 15.5, open: [9,0], close: [16,20] },
  { iso: 'HUN', ko: '헝가리', en: 'Hungary', zh: '匈牙利', region: 'europe', symbol: 'OTP.BD', tv: 'BET:BUX', gf: 'BUX:INDEXBDP', label: 'BSE (OTP)', exch: 'BSE', cb: 'MNB', bis: 'HU', curr: 'HUF', tz: 'Europe/Budapest', lat: 47.2, lon: 19.5, open: [9,0], close: [17,0] },
  { iso: 'ROU', ko: '루마니아', en: 'Romania', zh: '罗马尼亚', region: 'europe', symbol: 'TLV.RO', tv: 'BVB:BET', gf: 'BET:INDEXBVB', label: 'BVB (TLV)', exch: 'BVB', cb: 'BNR', bis: 'RO', curr: 'RON', tz: 'Europe/Bucharest', lat: 45.9, lon: 25.0, open: [10,0], close: [17,45] },
  { iso: 'TUR', ko: '튀르키예', en: 'Turkey', zh: '土耳其', region: 'europe', symbol: 'XU100.IS', tv: 'BIST:XU100', gf: 'XU100:INDEXIST', label: 'BIST 100', exch: 'Borsa IST', cb: 'CBRT', bis: 'TR', curr: 'TRY', tz: 'Europe/Istanbul', lat: 39.0, lon: 35.2, open: [10,0], close: [18,0] },

  // Americas (8)
  { iso: 'USA', ko: '미국', en: 'United States', zh: '美国', region: 'americas', symbol: '^GSPC', tv: 'SP:SPX', gf: '.INX:INDEXSP', label: 'S&P 500', exch: 'NYSE · NASDAQ', cb: 'Fed', bis: 'US', curr: 'USD', tz: 'America/New_York', lat: 39.8, lon: -98.5, open: [9,30], close: [16,0] },
  { iso: 'CAN', ko: '캐나다', en: 'Canada', zh: '加拿大', region: 'americas', symbol: '^GSPTSE', tv: 'TSX:TSX', gf: 'OSPTX:INDEXTSI', label: 'TSX', exch: 'TSX', cb: 'BoC', bis: 'CA', curr: 'CAD', tz: 'America/Toronto', lat: 56.1, lon: -106.3, open: [9,30], close: [16,0] },
  { iso: 'BRA', ko: '브라질', en: 'Brazil', zh: '巴西', region: 'americas', symbol: '^BVSP', tv: 'BMFBOVESPA:IBOV', gf: 'IBOV:INDEXBVMF', label: 'Bovespa', exch: 'B3', cb: 'BCB', bis: 'BR', curr: 'BRL', tz: 'America/Sao_Paulo', lat: -14.2, lon: -51.9, open: [10,0], close: [17,0] },
  { iso: 'MEX', ko: '멕시코', en: 'Mexico', zh: '墨西哥', region: 'americas', symbol: '^MXX', tv: 'BMV:ME', gf: 'ME:INDEXBMV', label: 'IPC', exch: 'BMV', cb: 'Banxico', bis: 'MX', curr: 'MXN', tz: 'America/Mexico_City', lat: 23.6, lon: -102.5, open: [8,30], close: [15,0] },
  { iso: 'ARG', ko: '아르헨티나', en: 'Argentina', zh: '阿根廷', region: 'americas', symbol: 'ARGT', tv: 'BCBA:IMV', gf: 'MERV:BCBA', label: 'MSCI AR', exch: 'BYMA', cb: 'BCRA', bis: 'AR', curr: 'ARS', tz: 'America/Argentina/Buenos_Aires', lat: -35.0, lon: -64.0, open: [11,0], close: [17,0] },
  { iso: 'CHL', ko: '칠레', en: 'Chile', zh: '智利', region: 'americas', symbol: 'ECH', tv: 'BCS:SP_IPSA', gf: 'IPSA:INDEXBCS', label: 'MSCI CL', exch: 'BCS', cb: 'BCCh', bis: 'CL', curr: 'CLP', tz: 'America/Santiago', lat: -33.4, lon: -70.6, open: [9,30], close: [16,0] },
  { iso: 'PER', ko: '페루', en: 'Peru', zh: '秘鲁', region: 'americas', symbol: 'EPU', tv: 'AMEX:EPU', gf: 'EPU:NYSEARCA', label: 'MSCI PE', exch: 'BVL', cb: 'BCRP', bis: 'PE', curr: 'PEN', tz: 'America/Lima', lat: -9.2, lon: -75.0, open: [9,0], close: [16,0] },
  { iso: 'COL', ko: '콜롬비아', en: 'Colombia', zh: '哥伦比亚', region: 'americas', symbol: 'EC', tv: 'NYSE:EC', gf: 'COLCAP:INDEXBVC', label: 'COLCAP/EC', exch: 'BVC', cb: 'BanRep', bis: 'CO', curr: 'COP', tz: 'America/Bogota', lat: 4.6, lon: -74.1, open: [9,30], close: [16,0] },

  // Middle East & Africa (9)
  { iso: 'SAU', ko: '사우디아라비아', en: 'Saudi Arabia', zh: '沙特阿拉伯', region: 'mea', symbol: 'KSA', tv: 'TADAWUL:TASI', gf: 'TASI:TADAWUL', label: 'MSCI SA', exch: 'Tadawul', cb: 'SAMA', bis: 'SA', curr: 'SAR', tz: 'Asia/Riyadh', lat: 24.0, lon: 45.0, open: [10,0], close: [15,0] },
  { iso: 'ISR', ko: '이스라엘', en: 'Israel', zh: '以色列', region: 'mea', symbol: '^TA125.TA', tv: 'TASE:TA125', gf: 'TA-125:TLV', label: 'TA-125', exch: 'TASE', cb: 'BOI', bis: 'IL', curr: 'ILS', tz: 'Asia/Jerusalem', lat: 31.5, lon: 34.8, open: [10,0], close: [17,25] },
  { iso: 'ARE', ko: '아랍에미리트', en: 'UAE', zh: '阿联酋', region: 'mea', symbol: 'UAE', tv: 'DFM:DFMGI', gf: 'DFMGI:DFM', label: 'MSCI UAE', exch: 'ADX/DFM', cb: 'CBUAE', bis: 'AE', curr: 'AED', tz: 'Asia/Dubai', lat: 24.2, lon: 54.4, open: [10,0], close: [14,45] },
  { iso: 'QAT', ko: '카타르', en: 'Qatar', zh: '卡塔尔', region: 'mea', symbol: 'QAT', tv: 'QSE:GNRI', gf: 'GNRI:QSE', label: 'MSCI QA', exch: 'QSE', cb: 'QCB', bis: 'QA', curr: 'QAR', tz: 'Asia/Qatar', lat: 25.3, lon: 51.2, open: [9,30], close: [13,15] },
  { iso: 'KWT', ko: '쿠웨이트', en: 'Kuwait', zh: '科威特', region: 'mea', symbol: 'KWT', tv: 'AMEX:KWT', gf: 'KWT:NYSEARCA', label: 'MSCI KW', exch: 'Boursa KW', cb: 'CBK', bis: 'KW', curr: 'KWD', tz: 'Asia/Kuwait', lat: 29.3, lon: 47.6, open: [9,0], close: [12,40] },
  { iso: 'ZAF', ko: '남아프리카공화국', en: 'South Africa', zh: '南非', region: 'mea', symbol: 'EZA', tv: 'JSE:J200', gf: 'JALSH:JSE', label: 'MSCI ZA', exch: 'JSE', cb: 'SARB', bis: 'ZA', curr: 'ZAR', tz: 'Africa/Johannesburg', lat: -29.0, lon: 24.0, open: [9,0], close: [17,0] },
  { iso: 'EGY', ko: '이집트', en: 'Egypt', zh: '埃及', region: 'mea', symbol: 'COMI.CA', tv: 'EGX:EGX30', gf: 'EGX30:INDEXEGX', label: 'EGX (CIB)', exch: 'EGX', cb: 'CBE', bis: 'EG', curr: 'EGP', tz: 'Africa/Cairo', lat: 26.8, lon: 30.8, open: [10,0], close: [14,30] },
  { iso: 'MAR', ko: '모로코', en: 'Morocco', zh: '摩洛哥', region: 'mea', symbol: 'IAM.PA', tv: 'CSEMA:MASI', gf: 'MASI:INDEXCAS', label: 'Maroc (IAM)', exch: 'CSE/EPA', cb: 'BAM', bis: 'MA', curr: 'MAD', tz: 'Africa/Casablanca', lat: 31.8, lon: -7.1, open: [9,30], close: [15,40] },
  { iso: 'NGA', ko: '나이지리아', en: 'Nigeria', zh: '尼日利亚', region: 'mea', symbol: 'AFK', tv: 'NSENG:NSEASI', gf: 'NGSEINDX:INDEXNGX', label: 'Africa/NG', exch: 'NGX', cb: 'CBN', bis: 'NG', curr: 'NGN', tz: 'Africa/Lagos', lat: 9.1, lon: 8.7, open: [10,0], close: [14,30] }
];

const FALLBACK_POLICY_RATES = {
  US: 4.38, KR: 3.00, JP: 0.50, XM: 3.15, GB: 4.75, CH: 0.50, CN: 3.10, AU: 4.35, NZ: 4.25,
  IN: 6.50, ID: 6.00, MY: 3.00, TH: 2.25, PH: 5.75, VN: 4.50, HK: 4.75, TW: 2.00, SG: 3.10,
  PK: 13.00, KZ: 15.25, LK: 8.00, SE: 2.50, NO: 4.50, DK: 2.85, PL: 5.75, CZ: 4.00, HU: 6.50,
  RO: 6.50, TR: 47.50, CA: 3.25, BR: 12.25, MX: 10.00, AR: 32.00, CL: 5.00, PE: 5.00, CO: 9.50,
  SA: 5.00, IL: 4.50, AE: 4.40, QA: 4.60, KW: 4.00, ZA: 7.75, EG: 27.25, MA: 2.50, NG: 27.50
};

function classifyTvRec(v) {
  if (!Number.isFinite(v)) return null;
  if (v >= 0.5) return 'STRONG_BUY';
  if (v >= 0.1) return 'BUY';
  if (v <= -0.5) return 'STRONG_SELL';
  if (v <= -0.1) return 'SELL';
  return 'NEUTRAL';
}

async function fetchTradingViewScanner(tickers) {
  const map = {};
  try {
    const r = await fetch('https://scanner.tradingview.com/global/scan', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'user-agent': 'Mozilla/5.0' },
      body: JSON.stringify({
        symbols: { tickers },
        columns: ['close', 'change', 'Perf.W', 'Perf.1M', 'Perf.Y', 'RSI', 'Recommend.All']
      }),
      signal: AbortSignal.timeout(12000)
    });
    if (!r.ok) throw new Error(`TV HTTP ${r.status}`);
    const j = await r.json();
    for (const row of j?.data || []) {
      const [close, chg, pw, pm, py, rsi, rec] = row.d || [];
      map[row.s] = {
        close: Number.isFinite(close) ? Number(close.toFixed(2)) : null,
        r1d: Number.isFinite(chg) ? Number(chg.toFixed(2)) : null,
        r1w: Number.isFinite(pw) ? Number(pw.toFixed(2)) : null,
        r1m: Number.isFinite(pm) ? Number(pm.toFixed(2)) : null,
        r1y: Number.isFinite(py) ? Number(py.toFixed(2)) : null,
        rsi: Number.isFinite(rsi) ? Number(rsi.toFixed(1)) : null,
        rec: Number.isFinite(rec) ? Number(rec.toFixed(2)) : null,
        signal: classifyTvRec(rec)
      };
    }
  } catch (e) {
    console.warn('TradingView Scanner fallback:', e.message);
  }
  return map;
}

async function fetchYahoo(symbol) {
  for (const range of ['1y', '3mo']) {
    try {
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=1d`;
      const r = await fetch(url, {
        headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
        signal: AbortSignal.timeout(12000)
      });
      if (!r.ok) continue;
      const j = await r.json();
      const res = j?.chart?.result?.[0];
      const rawCloses = res?.indicators?.quote?.[0]?.close || [];
      const timestamps = res?.timestamp || [];
      const clean = [];
      for (let i = 0; i < rawCloses.length; i++) {
        if (Number.isFinite(rawCloses[i]) && rawCloses[i] > 0) clean.push({ ts: timestamps[i], c: rawCloses[i] });
      }
      if (clean.length < 2) continue;
      const last = clean[clean.length - 1];
      const atBack = (n) => clean[Math.max(0, clean.length - 1 - n)].c;
      const pct = (prev) => Number((((last.c / prev) - 1) * 100).toFixed(2));
      return {
        src: 'Yahoo',
        price: Number(last.c.toFixed(2)),
        asOf: new Date(last.ts * 1000).toISOString().slice(0, 10),
        r1d: pct(atBack(1)),
        r1w: pct(atBack(5)),
        r1m: pct(atBack(21)),
        r1y: range === '1y' ? pct(clean[0].c) : null
      };
    } catch {}
  }
  throw new Error('Yahoo fetch failed');
}

async function fetchGoogleFinance(gfSymbol) {
  if (!gfSymbol) throw new Error('no gf symbol');
  const url = `https://www.google.com/finance/quote/${encodeURIComponent(gfSymbol)}?hl=en`;
  const r = await fetch(url, {
    headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
    signal: AbortSignal.timeout(12000)
  });
  if (!r.ok) throw new Error(`GF HTTP ${r.status}`);
  const html = await r.text();
  const pxMatch = html.match(/data-last-price="([0-9.]+)"/);
  const prevMatch = html.match(/Previous close<\/div><div[^>]*>[^0-9]*([0-9,]+\.?[0-9]*)/i);
  if (!pxMatch) throw new Error('GF price not found');
  const price = Number(pxMatch[1]);
  let r1d = 0;
  if (prevMatch) {
    const prev = Number(prevMatch[1].replace(/,/g, ''));
    if (Number.isFinite(prev) && prev > 0) r1d = Number((((price / prev) - 1) * 100).toFixed(2));
  }
  return {
    src: 'GoogleFinance',
    price: Number(price.toFixed(2)),
    asOf: new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10),
    r1d, r1w: null, r1m: null, r1y: null
  };
}

async function fetchBisPolicyRates() {
  const rates = {};
  try {
    const areas = [...new Set(INDICES.map((i) => i.bis))].join('+');
    const url = `https://stats.bis.org/api/v2/data/dataflow/BIS/WS_CBPOL/1.0/M.${areas}?lastNObservations=1&format=sdmx-json`;
    const r = await fetch(url, { headers: { 'user-agent': 'nasdaq100-lab/1.0' }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(`BIS HTTP ${r.status}`);
    const j = await r.json();
    const dims = j?.data?.structures?.[0]?.dimensions?.series || [];
    const areaIdx = dims.findIndex((d) => d.id === 'REF_AREA');
    const areaVals = dims[areaIdx]?.values || [];
    const series = j?.data?.dataSets?.[0]?.series || {};
    for (const [k, s] of Object.entries(series)) {
      const code = areaVals[Number(k.split(':')[areaIdx])]?.id;
      const obs = s.observations || {};
      const fk = Object.keys(obs)[0];
      const val = fk !== undefined ? Number(obs[fk]?.[0]) : null;
      if (code && Number.isFinite(val)) rates[code] = Number(val.toFixed(2));
    }
  } catch (e) {
    console.warn('BIS API fallback:', e.message);
  }
  return rates;
}

const [bisRates, tvMap] = await Promise.all([
  fetchBisPolicyRates(),
  fetchTradingViewScanner(INDICES.map((i) => i.tv))
]);

const countries = {};
let yahooOk = 0, gfOk = 0, tvOk = 0;

for (let i = 0; i < INDICES.length; i += 8) {
  const batch = INDICES.slice(i, i + 8);
  await Promise.all(batch.map(async (item) => {
    const tvData = tvMap[item.tv] || null;
    if (tvData && tvData.close != null) tvOk++;
    let d = null;
    try {
      d = await fetchYahoo(item.symbol);
      yahooOk++;
    } catch {
      if (tvData && tvData.close != null) {
        d = {
          src: 'TradingView',
          price: tvData.close,
          asOf: new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10),
          r1d: tvData.r1d, r1w: tvData.r1w, r1m: tvData.r1m, r1y: tvData.r1y
        };
      } else {
        try {
          d = await fetchGoogleFinance(item.gf);
          gfOk++;
        } catch (e2) {
          console.warn(`All failed for ${item.iso}: ${e2.message}`);
        }
      }
    }
    const liveBis = bisRates[item.bis];
    countries[item.iso] = {
      ...item,
      dataSource: d?.src ?? 'N/A',
      price: d?.price ?? tvData?.close ?? null,
      asOf: d?.asOf ?? null,
      r1d: d?.r1d ?? tvData?.r1d ?? null,
      r1w: d?.r1w ?? tvData?.r1w ?? null,
      r1m: d?.r1m ?? tvData?.r1m ?? null,
      r1y: d?.r1y ?? tvData?.r1y ?? null,
      tvRsi: tvData?.rsi ?? null,
      tvRec: tvData?.rec ?? null,
      tvSignal: tvData?.signal ?? null,
      policyRate: liveBis ?? FALLBACK_POLICY_RATES[item.bis] ?? null,
      policyRateSource: liveBis != null ? 'BIS Live' : 'BIS Ref'
    };
  }));
}

const out = {
  updatedAt: new Date().toISOString(),
  updatedDate: new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10),
  source: 'TradingView Scanner · Yahoo Finance · Google Finance · BIS',
  okCount: Object.values(countries).filter((c) => c.price != null).length,
  tvOk,
  yahooOk,
  gfOk,
  totalCount: INDICES.length,
  bisCount: Object.keys(bisRates).length,
  countries
};

writeFileSync('apps/globe/market-data.json', JSON.stringify(out, null, 2) + '\n');
console.log(`Saved apps/globe/market-data.json (Total=${out.okCount}/${INDICES.length}: TV=${tvOk}, Yahoo=${yahooOk}, GF=${gfOk})`);
