import { CareerEra } from '../types/career';

export interface StaffCandidate {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  name: string;
  role: 'OF' | 'DF';
  rating: number;
  trait: string;
  costCc: number;
  age: number;
  morale: number;
  skinTone: string;
  hairColor: string;
  faceStyle: number;
}

export const COORDINATOR_FIRST_NAMES: readonly string[] = [
  'Aaron', 'Adam', 'Adrian', 'Alex', 'Andrew', 'Anthony', 'Arthur', 'Austin',
  'Ben', 'Bill', 'Blake', 'Bob', 'Brad', 'Brandon', 'Brian', 'Brock',
  'Bruce', 'Bryan', 'Caleb', 'Carl', 'Carlos', 'Chad', 'Charles', 'Chris',
  'Chuck', 'Cliff', 'Clint', 'Cole', 'Connor', 'Corey', 'Craig', 'Curtis',
  'Dan', 'Danny', 'Dante', 'Darren', 'Dave', 'David', 'Dean', 'Dennis',
  'Derek', 'Devin', 'Don', 'Doug', 'Drew', 'Dustin', 'Eddie', 'Eric',
  'Ethan', 'Frank', 'Fred', 'Gabe', 'Garrett', 'Gary', 'Gavin', 'Gene',
  'George', 'Grant', 'Greg', 'Hank', 'Harold', 'Ian', 'Isaac', 'Jack',
  'Jacob', 'Jake', 'James', 'Jared', 'Jason', 'Jay', 'Jeff', 'Jeremy',
  'Jerry', 'Jesse', 'Jim', 'Joe', 'Joel', 'John', 'Jon', 'Jordan',
  'Josh', 'Justin', 'Keith', 'Kelly', 'Ken', 'Kevin', 'Kirby', 'Kurt',
  'Kyle', 'Lamar', 'Lance', 'Larry', 'Liam', 'Lincoln', 'Logan', 'Luke',
  'Marcus', 'Mark', 'Matt', 'Mike',
];

export const COORDINATOR_LAST_NAMES: readonly string[] = [
  'Adams', 'Allen', 'Alvarez', 'Amadi', 'Anderson', 'Anenih', 'Armstrong', 'Arnold',
  'Badgley', 'Bailey', 'Baker', 'Banks', 'Barnes', 'Barnett', 'Barton', 'Bates',
  'Beamer', 'Beck', 'Bell', 'Bennett', 'Benson', 'Berry', 'Bishop', 'Black',
  'Blair', 'Boyd', 'Bradley', 'Brady', 'Brooks', 'Brown', 'Bryant', 'Burke',
  'Burns', 'Butler', 'Caldwell', 'Campbell', 'Carr', 'Carroll', 'Carter', 'Castillo',
  'Chambers', 'Chapman', 'Cignetti', 'Clark', 'Clay', 'Clements', 'Cole', 'Coleman',
  'Collins', 'Conner', 'Cook', 'Cooper', 'Cox', 'Crawford', 'Cross', 'Cunningham',
  'Curtis', 'Daniels', 'Davidson', 'Davis', 'Dawson', 'Day', 'Delgado', 'Diaz',
  'Dixon', 'Douglas', 'Duncan', 'Dunn', 'Edwards', 'Elliott', 'Ellis', 'Evans',
  'Fickell', 'Fields', 'Fisher', 'Fleming', 'Flores', 'Ford', 'Foster', 'Fowler',
  'Franklin', 'Freeman', 'Fuller', 'Galloway', 'Garcia', 'Garrett', 'Gibson', 'Gilbert',
  'Glenn', 'Gomez', 'Gonzalez', 'Gordon', 'Graham', 'Grant', 'Graves', 'Gray',
  'Green', 'Greene', 'Griffin', 'Hall', 'Hamilton', 'Hamlin', 'Hancock', 'Hansen',
  'Harper', 'Harris', 'Harrison', 'Hart', 'Harvey', 'Hayes', 'Henderson', 'Henry',
  'Hicks', 'Hill', 'Hoffman', 'Holcomb', 'Holland', 'Holmes', 'Holt', 'Howard',
  'Howell', 'Hudson', 'Hughes', 'Hunt', 'Hunter', 'Ingram', 'Jackson', 'Jacobs',
  'James', 'Jenkins', 'Jensen', 'Johnson', 'Johnston', 'Jones', 'Jordan', 'Kelley',
  'Kelly', 'Kennedy', 'King', 'Kiffin', 'Knight', 'Kubiak', 'LaFleur', 'Lambert',
  'Lane', 'Lanning', 'Larson', 'Lawrence', 'Lawson', 'Lee', 'Lewis', 'Little',
  'Logan', 'Long', 'Lopez', 'Lucas', 'Lynch', 'Macdonald', 'Malone', 'Manning',
  'Marshall', 'Martin', 'Martinez', 'Mason', 'Matthew', 'Matthews', 'Maxwell', 'McCarthy',
  'McCoy', 'McDaniel', 'McDonald', 'McVay', 'Mendoza', 'Meyer', 'Miles', 'Miller',
  'Mills', 'Minter', 'Mitchell', 'Monken', 'Moore', 'Morales', 'Morgan', 'Morris',
  'Morrison', 'Mullen', 'Murphy', 'Murray', 'Myers', 'Neal', 'Nelson', 'Newman',
  'Nichols', 'Norris', 'Norvell', 'O\'Brien', 'Oliver', 'Olson', 'Ortiz', 'Owens',
  'Palmer', 'Parker', 'Patterson', 'Payne', 'Payton', 'Perez', 'Perkins', 'Perry',
  'Peters', 'Peterson', 'Phillips', 'Pierce', 'Porter', 'Powell', 'Price', 'Quinn',
  'Ramirez', 'Ramos', 'Ramsey', 'Ray', 'Reed', 'Reese', 'Reid', 'Reyes',
  'Reynolds', 'Rhodes', 'Rhule', 'Rice', 'Richards', 'Richardson', 'Riley', 'Rivera',
  'Roberts', 'Robertson', 'Robinson', 'Rodriguez', 'Rogers', 'Romero', 'Rose', 'Ross',
  'Russell', 'Ryan', 'Sanchez', 'Sanders', 'Sarkisian', 'Schumann', 'Scott', 'Shanahan',
  'Shaw', 'Shelton', 'Shula', 'Simmons', 'Simpson', 'Sims', 'Smart', 'Smith',
  'Snyder', 'Spagnuolo', 'Spencer', 'Staley', 'Stanley', 'Steele', 'Stephens', 'Stevens',
  'Stewart', 'Stone', 'Sutton', 'Taylor', 'Thomas', 'Thompson', 'Thornton', 'Todd',
  'Torres', 'Tucker', 'Turner', 'Vargas', 'Vaughn', 'Velez', 'Venables', 'Wade',
  'Wagner', 'Walker', 'Wallace', 'Walsh', 'Ward', 'Warren', 'Washington', 'Watkins',
  'Watson', 'Weaver', 'Webb', 'Wells', 'West', 'Wheeler', 'White', 'Williams',
  'Williamson', 'Willis', 'Wilson', 'Wood', 'Woods', 'Wright', 'Young', 'Zimmer',
];

export const COORDINATOR_POOL_SIZE =
  COORDINATOR_FIRST_NAMES.length * COORDINATOR_LAST_NAMES.length;

const OF_TRAITS = [
  'Developer',
  'Talent Spotter',
  'Motivator',
  'Positive',
  'Tactician',
  'Air Raid',
  'Red Zone',
  'QB Guru',
  'Play Action',
  'Tempo',
  'OL Builder',
  'Route Lab',
] as const;

const DF_TRAITS = [
  'Physio',
  'Likeable',
  'Blitz Edge',
  'Ball Hawk',
  'Mastermind',
  'Hybrid D',
  'Recruiter',
  'Discipline',
  'Run Stopper',
  'Pass Rush',
  'Zone Lock',
  'Man Press',
] as const;

const SKIN_TONES = ['#f8d9c2', '#f1c29b', '#e0ac69', '#c68642', '#9d6237', '#6b4226', '#4a2c18'];
const HAIR_COLORS = ['#18181b', '#27272a', '#451a03', '#713f12', '#a16207', '#6b7280', '#9ca3af', '#7f1d1d'];

function mix32(n: number): number {
  let h = (n | 0) ^ 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export function buildCoordinatorByIndex(
  rawIndex: number,
  role: 'OF' | 'DF',
  era: CareerEra = 'COLLEGE',
  slotKey = '0'
): StaffCandidate {
  const idx = ((rawIndex | 0) % COORDINATOR_POOL_SIZE + COORDINATOR_POOL_SIZE) % COORDINATOR_POOL_SIZE;
  const fIdx = Math.floor(idx / COORDINATOR_LAST_NAMES.length) % COORDINATOR_FIRST_NAMES.length;
  const lIdx = idx % COORDINATOR_LAST_NAMES.length;
  const firstName = COORDINATOR_FIRST_NAMES[fIdx];
  const lastName = COORDINATOR_LAST_NAMES[lIdx];
  const roleSalt = role === 'OF' ? 0x11a3 : 0x57b9;
  const h1 = mix32(idx * 2654435761 + roleSalt);
  const h2 = mix32(h1 ^ 0x7f4a7c15);
  const h3 = mix32(h2 ^ 0x2c1b3c6d);

  // Realistic bell-ish star rating curve (1.0 to 5.0 in half-star steps)
  const roll = h1 % 100;
  let rating: number;
  if (era === 'HIGH_SCHOOL') {
    rating = roll < 10 ? 1.0 : roll < 28 ? 1.5 : roll < 52 ? 2.0 : roll < 74 ? 2.5 : roll < 89 ? 3.0 : roll < 97 ? 3.5 : 4.0;
  } else if (era === 'NFL') {
    rating = roll < 6 ? 1.5 : roll < 18 ? 2.0 : roll < 38 ? 2.5 : roll < 62 ? 3.0 : roll < 82 ? 3.5 : roll < 94 ? 4.0 : roll < 99 ? 4.5 : 5.0;
  } else {
    rating = roll < 8 ? 1.5 : roll < 24 ? 2.0 : roll < 48 ? 2.5 : roll < 72 ? 3.0 : roll < 88 ? 3.5 : roll < 96 ? 4.0 : 4.5;
  }

  const traits = role === 'OF' ? OF_TRAITS : DF_TRAITS;
  const trait = traits[h2 % traits.length];
  const age = 29 + (h3 % 37); // 29-65
  const morale = 48 + ((h1 >>> 8) % 46); // 48-93
  const baseCost = Math.round(rating * 5.2 + ((h2 >>> 10) % 5) - 1);
  const costCc = Math.max(6, Math.min(30, baseCost));

  return {
    id: `${role.toLowerCase()}_${slotKey}_${idx}`,
    firstName,
    lastName,
    fullName: `${firstName} ${lastName}`,
    name: lastName,
    role,
    rating,
    trait,
    costCc,
    age,
    morale,
    skinTone: SKIN_TONES[(h2 >>> 4) % SKIN_TONES.length],
    hairColor: age >= 57 ? '#9ca3af' : HAIR_COLORS[(h3 >>> 5) % HAIR_COLORS.length],
    faceStyle: (h3 >>> 12) % 12,
  };
}

export function generateCoordinatorMarket(
  refreshSeed: number,
  saveSalt: string,
  era: CareerEra
): StaffCandidate[] {
  let seedHash = 2166136261;
  for (let i = 0; i < saveSalt.length; i++) {
    seedHash ^= saveSalt.charCodeAt(i);
    seedHash = Math.imul(seedHash, 16777619);
  }
  const base = (seedHash >>> 0) + Math.imul((refreshSeed | 0) + 1, 7919);

  const usedLast = new Set<string>();
  const pickUnique = (role: 'OF' | 'DF', count: number): StaffCandidate[] => {
    const out: StaffCandidate[] = [];
    let attempt = 0;
    while (out.length < count && attempt < 40) {
      const idx = mix32(base + attempt * 997 + (role === 'OF' ? 17 : 521)) % COORDINATOR_POOL_SIZE;
      const cand = buildCoordinatorByIndex(idx, role, era, `${refreshSeed}_${out.length}`);
      attempt++;
      if (usedLast.has(cand.lastName)) continue;
      usedLast.add(cand.lastName);
      out.push(cand);
    }
    return out;
  };

  return [...pickUnique('OF', 4), ...pickUnique('DF', 4)];
}
