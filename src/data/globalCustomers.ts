import type {
  CustomerAccountType,
  CustomerKycStatus,
  CustomerTier,
  GlobalCustomer,
  GlobalRegion,
} from '../types/solartique';

interface CountryPool {
  code: string;
  name: string;
  cities: string[];
  region: GlobalRegion;
  regionLabel: string;
  currency: GlobalCustomer['preferredCurrency'];
  firstNames: string[];
  lastNames: string[];
  domains: string[];
}

const COUNTRY_POOLS: CountryPool[] = [
  {
    code: 'KR',
    name: '대한민국',
    cities: ['서울', '부산', '분당', '제주'],
    region: 'APAC',
    regionLabel: '아시아·태평양',
    currency: 'KRW',
    firstNames: ['도윤', '서연', '지훈', '민서', '현우', '유진', '태양', '수빈'],
    lastNames: ['김', '이', '박', '최', '정', '강', '조', '윤'],
    domains: ['solartique.kr', 'hanmail.net', 'naver.com', 'kfinance.co.kr'],
  },
  {
    code: 'US',
    name: '미국',
    cities: ['New York', 'San Francisco', 'Miami', 'Austin'],
    region: 'NA',
    regionLabel: '북미',
    currency: 'USD',
    firstNames: ['Marcus', 'Elena', 'Nathan', 'Olivia', 'Daniel', 'Chloe', 'Ethan', 'Hannah'],
    lastNames: ['Vance', 'Sterling', 'Mercer', 'Bennett', 'Hayes', 'Brooks', 'Carter', 'Mitchell'],
    domains: ['gmail.com', 'veridian.us', 'pacificcap.com', 'outlook.com'],
  },
  {
    code: 'JP',
    name: '일본',
    cities: ['Tokyo', 'Osaka', 'Yokohama', 'Fukuoka'],
    region: 'APAC',
    regionLabel: '아시아·태평양',
    currency: 'JPY',
    firstNames: ['Kenji', 'Haruka', 'Ren', 'Yuki', 'Daiki', 'Aoi', 'Sota', 'Mina'],
    lastNames: ['Takahashi', 'Sato', 'Watanabe', 'Tanaka', 'Kobayashi', 'Nakamura', 'Yamamoto'],
    domains: ['nifty.jp', 'tokyoasset.jp', 'icloud.com', 'gmail.com'],
  },
  {
    code: 'SG',
    name: '싱가포르',
    cities: ['Marina Bay', 'Orchard', 'Raffles Place'],
    region: 'APAC',
    regionLabel: '아시아·태평양',
    currency: 'SGD',
    firstNames: ['Wei-Lin', 'Rachel', 'Darren', 'Mei', 'Jian', 'Cheryl', 'Nicholas'],
    lastNames: ['Tan', 'Lim', 'Ng', 'Goh', 'Chua', 'Ong', 'Koh'],
    domains: ['apexsg.com', 'singnet.com.sg', 'merlioncap.sg', 'gmail.com'],
  },
  {
    code: 'GB',
    name: '영국',
    cities: ['London', 'Manchester', 'Edinburgh'],
    region: 'EU',
    regionLabel: '유럽',
    currency: 'GBP',
    firstNames: ['Arthur', 'Charlotte', 'Oliver', 'Amelia', 'George', 'Isla', 'Henry'],
    lastNames: ['Whitaker', 'Pemberton', 'Clarke', 'Davies', 'Fletcher', 'Wright'],
    domains: ['mayfairwealth.co.uk', 'proton.me', 'outlook.co.uk'],
  },
  {
    code: 'AE',
    name: '아랍에미리트',
    cities: ['Dubai', 'Abu Dhabi'],
    region: 'MENA',
    regionLabel: '중동',
    currency: 'AED',
    firstNames: ['Tariq', 'Amina', 'Khalid', 'Layla', 'Omar', 'Nadia', 'Zayed'],
    lastNames: ['Al-Mansoor', 'Al-Hashimi', 'Al-Maktoum', 'Al-Nuaimi', 'Al-Suwaidi'],
    domains: ['difc-capital.ae', 'emirates.ae', 'gulffund.ae'],
  },
  {
    code: 'CH',
    name: '스위스',
    cities: ['Zurich', 'Geneva', 'Basel'],
    region: 'EU',
    regionLabel: '유럽',
    currency: 'EUR',
    firstNames: ['Lukas', 'Sophia', 'Fabian', 'Lea', 'Matteo', 'Nora'],
    lastNames: ['Keller', 'Meier', 'Schneider', 'Weber', 'Huber', 'Brunner'],
    domains: ['helvetia-trust.ch', 'bluewin.ch', 'proton.me'],
  },
  {
    code: 'DE',
    name: '독일',
    cities: ['Frankfurt', 'Munich', 'Berlin'],
    region: 'EU',
    regionLabel: '유럽',
    currency: 'EUR',
    firstNames: ['Maximilian', 'Clara', 'Jonas', 'Hannah', 'Felix', 'Amelie'],
    lastNames: ['Richter', 'Vogel', 'Hoffmann', 'Schäfer', 'Koch', 'Bauer'],
    domains: ['rheinbank.de', 'web.de', 'fintech-eu.de'],
  },
  {
    code: 'HK',
    name: '홍콩',
    cities: ['Central', 'Kowloon', 'Admiralty'],
    region: 'APAC',
    regionLabel: '아시아·태평양',
    currency: 'USD',
    firstNames: ['Adrian', 'Vivian', 'Kelvin', 'Stephanie', 'Raymond', 'Grace'],
    lastNames: ['Leung', 'Cheung', 'Wong', 'Ho', 'Chan', 'Lam'],
    domains: ['victoriacapital.hk', 'hkmail.com', 'gmail.com'],
  },
  {
    code: 'FR',
    name: '프랑스',
    cities: ['Paris', 'Lyon', 'Nice'],
    region: 'EU',
    regionLabel: '유럽',
    currency: 'EUR',
    firstNames: ['Antoine', 'Claire', 'Julien', 'Camille', 'Baptiste', 'Manon'],
    lastNames: ['Moreau', 'Laurent', 'Lefèvre', 'Roux', 'Fontaine', 'Mercier'],
    domains: ['lumiere-invest.fr', 'orange.fr', 'proton.me'],
  },
  {
    code: 'CA',
    name: '캐나다',
    cities: ['Toronto', 'Vancouver', 'Montreal'],
    region: 'NA',
    regionLabel: '북미',
    currency: 'USD',
    firstNames: ['Liam', 'Maya', 'Noah', 'Zoe', 'Owen', 'Aria'],
    lastNames: ['Tremblay', 'Gagnon', 'MacLeod', 'Campbell', 'Stewart', 'Roy'],
    domains: ['northstar.ca', 'gmail.com', 'outlook.com'],
  },
  {
    code: 'AU',
    name: '호주',
    cities: ['Sydney', 'Melbourne', 'Brisbane'],
    region: 'APAC',
    regionLabel: '아시아·태평양',
    currency: 'USD',
    firstNames: ['Lachlan', 'Ruby', 'Jack', 'Sienna', 'Cooper', 'Matilda'],
    lastNames: ['O’Connor', 'Kelly', 'Murphy', 'Walsh', 'Anderson', 'Taylor'],
    domains: ['harbourfunds.au', 'icloud.com', 'gmail.com'],
  },
  {
    code: 'SA',
    name: '사우디아라비아',
    cities: ['Riyadh', 'Jeddah'],
    region: 'MENA',
    regionLabel: '중동',
    currency: 'AED',
    firstNames: ['Faisal', 'Reem', 'Saud', 'Dana', 'Turki', 'Lama'],
    lastNames: ['Al-Qahtani', 'Al-Harbi', 'Al-Otaibi', 'Al-Dosari', 'Al-Ghamdi'],
    domains: ['riyadhventures.sa', 'neomcap.sa'],
  },
  {
    code: 'TW',
    name: '대만',
    cities: ['Taipei', 'Hsinchu', 'Kaohsiung'],
    region: 'APAC',
    regionLabel: '아시아·태평양',
    currency: 'USD',
    firstNames: ['Yu-Chen', 'Pei-Shan', 'Bo-Han', 'Chia-Ling', 'Ting-Wei'],
    lastNames: ['Lin', 'Chen', 'Huang', 'Chang', 'Wu'],
    domains: ['formosacap.tw', 'gmail.com'],
  },
  {
    code: 'NL',
    name: '네덜란드',
    cities: ['Amsterdam', 'Rotterdam'],
    region: 'EU',
    regionLabel: '유럽',
    currency: 'EUR',
    firstNames: ['Daan', 'Emma', 'Sem', 'Tess', 'Bram', 'Lotte'],
    lastNames: ['de Vries', 'van Dijk', 'Bakker', 'Visser', 'Smit'],
    domains: ['amstelwealth.nl', 'proton.me'],
  },
  {
    code: 'VN',
    name: '베트남',
    cities: ['Ho Chi Minh', 'Hanoi'],
    region: 'APAC',
    regionLabel: '아시아·태평양',
    currency: 'USD',
    firstNames: ['Minh', 'Linh', 'Duc', 'Anh', 'Tuan', 'Thao'],
    lastNames: ['Nguyen', 'Tran', 'Le', 'Pham', 'Hoang'],
    domains: ['saigonfin.vn', 'gmail.com'],
  },
];

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function makeWallet(seed: number): string {
  const hex = '0123456789abcdef';
  let out = '0x';
  for (let i = 0; i < 40; i++) {
    out += hex[Math.floor(seededRandom(seed * 41 + i * 13) * 16)];
  }
  return out;
}

export function generateGlobalCustomers(count = 100): GlobalCustomer[] {
  const list: GlobalCustomer[] = [];

  // 1번 고객: B2C 모바일 데모 활성 계정 (김도윤)
  list.push({
    id: 'GS-GLB-0001',
    name: 'Doyun Kim',
    localName: '김도윤',
    email: 'doyun.kim@solartique.kr',
    countryCode: 'KR',
    countryName: '대한민국',
    city: '서울',
    region: 'APAC',
    regionLabel: '아시아·태평양',
    preferredCurrency: 'KRW',
    accountType: '개인',
    tier: 'Diamond VIP',
    kycStatus: 'verified',
    passkeyEnabled: true,
    zeroTouchEnabled: true,
    visaCardLast4: '8910',
    visaCardPaused: false,
    sretHoldingUsd: 10_949,
    stusdBalanceUsd: 45.0,
    solartiStaked: 12_500,
    annualLimitUsedPct: 37.5,
    aiFdsRiskScore: 12,
    walletAddress: '0x71c4a91f3b8e20d41a5f9e71b30d84e9021a8910',
    joinedDate: '2026-03-14',
    lastActiveAt: '2026-12-25 14:19',
    adminNote: 'B2C 모바일 데모 연동 계정 · SOLARTI VIP 수수료 40% 할인 적용',
  });

  for (let i = 2; i <= count; i++) {
    const pool = COUNTRY_POOLS[(i * 7 + Math.floor(seededRandom(i) * 5)) % COUNTRY_POOLS.length];
    const first = pool.firstNames[Math.floor(seededRandom(i * 3) * pool.firstNames.length)];
    const last = pool.lastNames[Math.floor(seededRandom(i * 5) * pool.lastNames.length)];
    const city = pool.cities[Math.floor(seededRandom(i * 11) * pool.cities.length)];
    const domain = pool.domains[Math.floor(seededRandom(i * 13) * pool.domains.length)];

    const isKorean = pool.code === 'KR';
    const fullName = isKorean ? `${last}${first}` : `${first} ${last}`;
    const emailSlug = isKorean
      ? `member${String(i).padStart(3, '0')}`
      : `${first.toLowerCase().replace(/[^a-z]/g, '')}.${last.toLowerCase().replace(/[^a-z]/g, '')}${i % 9 === 0 ? i : ''}`;

    const rType = seededRandom(i * 17);
    const accountType: CustomerAccountType = rType > 0.78 ? '법인·기관' : '개인';

    const rKyc = seededRandom(i * 19);
    let kycStatus: CustomerKycStatus = 'verified';
    if (rKyc > 0.94) kycStatus = 'frozen';
    else if (rKyc > 0.87) kycStatus = 'reverify';
    else if (rKyc > 0.79) kycStatus = 'pending';

    const rTier = seededRandom(i * 23);
    const tier: CustomerTier =
      accountType === '법인·기관' || rTier > 0.74
        ? 'Diamond VIP'
        : rTier > 0.38
          ? 'Gold VIP'
          : 'Standard';

    const baseSret =
      accountType === '법인·기관'
        ? 48_000 + Math.round(seededRandom(i * 29) * 180_000)
        : tier === 'Diamond VIP'
          ? 18_000 + Math.round(seededRandom(i * 29) * 42_000)
          : tier === 'Gold VIP'
            ? 5_000 + Math.round(seededRandom(i * 29) * 14_000)
            : 800 + Math.round(seededRandom(i * 29) * 4_500);

    const stusdBalanceUsd = Number(
      (
        (accountType === '법인·기관' ? 4_500 : 120) +
        seededRandom(i * 31) * (accountType === '법인·기관' ? 28_000 : 3_200)
      ).toFixed(2),
    );

    const solartiStaked =
      tier === 'Diamond VIP'
        ? 10_000 + Math.round(seededRandom(i * 37) * 40_000)
        : tier === 'Gold VIP'
          ? 2_500 + Math.round(seededRandom(i * 37) * 7_000)
          : Math.round(seededRandom(i * 37) * 1_800);

    const aiFdsRiskScore =
      kycStatus === 'frozen'
        ? 78 + Math.floor(seededRandom(i * 43) * 19)
        : kycStatus === 'reverify'
          ? 42 + Math.floor(seededRandom(i * 43) * 24)
          : 6 + Math.floor(seededRandom(i * 43) * 26);

    const month = String(1 + Math.floor(seededRandom(i * 47) * 11)).padStart(2, '0');
    const day = String(1 + Math.floor(seededRandom(i * 53) * 27)).padStart(2, '0');
    const activeDay = String(18 + Math.floor(seededRandom(i * 59) * 8)).padStart(2, '0');
    const activeHour = String(Math.floor(seededRandom(i * 61) * 24)).padStart(2, '0');
    const activeMin = String(Math.floor(seededRandom(i * 67) * 60)).padStart(2, '0');

    list.push({
      id: `GS-GLB-${String(i).padStart(4, '0')}`,
      name: fullName,
      email: `${emailSlug}@${domain}`,
      countryCode: pool.code,
      countryName: pool.name,
      city,
      region: pool.region,
      regionLabel: pool.regionLabel,
      preferredCurrency: pool.currency,
      accountType,
      tier,
      kycStatus,
      passkeyEnabled: kycStatus === 'verified' ? seededRandom(i * 71) > 0.08 : seededRandom(i * 71) > 0.5,
      zeroTouchEnabled: kycStatus === 'verified' && seededRandom(i * 73) > 0.24,
      visaCardLast4: String(1000 + Math.floor(seededRandom(i * 79) * 8999)),
      visaCardPaused: kycStatus === 'frozen',
      sretHoldingUsd: baseSret,
      stusdBalanceUsd,
      solartiStaked,
      annualLimitUsedPct: Number((8 + seededRandom(i * 83) * 84).toFixed(1)),
      aiFdsRiskScore,
      walletAddress: makeWallet(i),
      joinedDate: `2026-${month}-${day}`,
      lastActiveAt: `2026-12-${activeDay} ${activeHour}:${activeMin}`,
      adminNote:
        kycStatus === 'frozen'
          ? '이상거래 패턴 감지 및 ERC-3643 소명 서류 제출 대기'
          : kycStatus === 'reverify'
            ? '여권·거주지 증명 갱신 요청 발송됨'
            : kycStatus === 'pending'
              ? '신규 글로벌 KYC 화이트리스트 심사 대기 중'
              : '',
    });
  }

  return list;
}

export const INITIAL_GLOBAL_CUSTOMERS: GlobalCustomer[] = generateGlobalCustomers(100);
