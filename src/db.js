const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

const db = {
  users: [],
  talks: [],
  roadmaps: {},         // { [userId]: [talkId, ...] }
  ratings: [],
  blacklistedTokens: new Set(),
};

function seed() {
  const adminId = uuidv4();
  const speakerId = uuidv4();
  const attendeeId = uuidv4();

  db.users.push(
    {
      id: adminId,
      name: 'Admin User',
      email: 'admin@stareast.com',
      password: bcrypt.hashSync('admin123', 10),
      role: 'admin',
      bio: null,
      photo: null,
      socialLinks: {},
      createdAt: new Date().toISOString(),
    },
    {
      id: speakerId,
      name: 'Jane Speaker',
      email: 'jane@stareast.com',
      password: bcrypt.hashSync('speaker123', 10),
      role: 'speaker',
      bio: 'Testing expert with 10 years of experience in exploratory and automation testing.',
      photo: null,
      socialLinks: { twitter: '@janespeaker', linkedin: 'linkedin.com/in/janespeaker' },
      createdAt: new Date().toISOString(),
    },
    {
      id: attendeeId,
      name: 'John Attendee',
      email: 'john@stareast.com',
      password: bcrypt.hashSync('attendee123', 10),
      role: 'attendee',
      bio: null,
      photo: null,
      socialLinks: {},
      createdAt: new Date().toISOString(),
    }
  );

  const talk1Id = uuidv4();
  const talk2Id = uuidv4();

  db.talks.push(
    {
      id: talk1Id,
      title: 'Exploratory Testing Masterclass',
      description: 'A deep dive into exploratory testing techniques used in modern agile teams.',
      speakerId: speakerId,
      track: 'Testing Fundamentals',
      room: 'Hall A',
      startTime: '09:00',
      endTime: '10:00',
      day: '2026-05-05',
      createdAt: new Date().toISOString(),
    },
    {
      id: talk2Id,
      title: 'AI in Test Automation',
      description: 'How artificial intelligence is transforming the world of test automation.',
      speakerId: speakerId,
      track: 'Automation',
      room: 'Hall B',
      startTime: '10:30',
      endTime: '11:30',
      day: '2026-05-05',
      createdAt: new Date().toISOString(),
    }
  );

  db.roadmaps[attendeeId] = [talk1Id];

  db.ratings.push({
    id: uuidv4(),
    userId: attendeeId,
    talkId: talk1Id,
    stars: 5,
    comment: 'Absolutely excellent talk! Very practical and engaging.',
    createdAt: new Date().toISOString(),
  });
}

seed();

module.exports = db;
