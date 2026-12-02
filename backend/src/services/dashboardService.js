const { prisma } = require('../config/prisma');

function monthRange(now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return { start, end };
}

function decimalToNumber(value) {
  return value ? Number(value) : 0;
}

async function getDashboardSummary() {
  const now = new Date();
  const { start, end } = monthRange(now);

  const [
    activeMembers,
    newMembers,
    memberBirthdays,
    memberGenders,
    totalVisitors,
    newVisitors,
    pendingFollowUps,
    latestSession,
    monthlySessions,
    contributionRows,
    expenses,
    smsCredits,
    failedMessages,
    upcomingEvents
  ] = await Promise.all([
    prisma.member.count({ where: { membershipStatus: 'ACTIVE' } }),
    prisma.member.count({ where: { createdAt: { gte: start, lt: end } } }),
    prisma.member.findMany({ select: { dateOfBirth: true } }),
    prisma.member.groupBy({ by: ['gender'], _count: { _all: true } }),
    prisma.visitor.count(),
    prisma.visitor.count({ where: { createdAt: { gte: start, lt: end } } }),
    prisma.visitor.count({ where: { followUpStatus: 'PENDING' } }),
    prisma.attendanceSession.findFirst({
      orderBy: { sessionDate: 'desc' },
      select: { totalCount: true, _count: { select: { records: { where: { present: true } } } } }
    }),
    prisma.attendanceSession.findMany({
      where: { sessionDate: { gte: start, lt: end } },
      select: { totalCount: true, _count: { select: { records: { where: { present: true } } } } }
    }),
    prisma.contribution.findMany({
      where: { contributionDate: { gte: start, lt: end }, isReversal: false },
      select: { amount: true, paidAmount: true, category: true }
    }),
    prisma.expense.aggregate({
      where: { expenseDate: { gte: start, lt: end }, status: 'PAID' },
      _sum: { amount: true }
    }),
    prisma.smsCreditTransaction.aggregate({ _sum: { amount: true } }),
    prisma.message.count({ where: { status: 'FAILED', createdAt: { gte: start, lt: end } } }),
    prisma.event.findMany({
      where: { startsAt: { gte: now } },
      orderBy: { startsAt: 'asc' },
      take: 4,
      select: { id: true, title: true, location: true, startsAt: true }
    })
  ]);

  const gender = memberGenders.reduce((totals, entry) => {
    const key = entry.gender?.toLowerCase();
    if (key === 'male') totals.male += entry._count._all;
    else if (key === 'female') totals.female += entry._count._all;
    else totals.unknown += entry._count._all;
    return totals;
  }, { male: 0, female: 0, unknown: 0 });

  const monthlyAttendance = monthlySessions.map((session) => session.totalCount ?? session._count.records);
  const attendanceAverage = monthlyAttendance.length
    ? Math.round(monthlyAttendance.reduce((sum, count) => sum + count, 0) / monthlyAttendance.length)
    : 0;

  return {
    members: {
      active: activeMembers,
      newThisMonth: newMembers,
      birthdaysThisMonth: memberBirthdays.filter((member) => member.dateOfBirth?.getMonth() === now.getMonth()).length,
      gender
    },
    visitors: {
      total: totalVisitors,
      newThisMonth: newVisitors,
      pendingFollowUps
    },
    attendance: {
      latestServiceTotal: latestSession?.totalCount ?? latestSession?._count.records ?? 0,
      monthlyAverage: attendanceAverage
    },
    finance: {
      contributionsThisMonth: contributionRows.reduce((sum, contribution) => {
        if (contribution.category === 'PLEDGE') return sum + decimalToNumber(contribution.paidAmount);
        return sum + decimalToNumber(contribution.amount);
      }, 0),
      expensesThisMonth: decimalToNumber(expenses._sum.amount),
      pledgeProgressPercent: 0
    },
    messaging: {
      smsCreditBalance: decimalToNumber(smsCredits._sum.amount),
      failedMessagesThisMonth: failedMessages
    },
    upcomingEvents: upcomingEvents.map((event) => ({
      ...event,
      date: event.startsAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    }))
  };
}

module.exports = { getDashboardSummary };
