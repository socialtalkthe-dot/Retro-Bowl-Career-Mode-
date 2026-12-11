import { CareerEra, DilemmaEvent, Position } from '../types/career';

export function generatePlayerDilemma(
  era: Exclude<CareerEra, 'RETIRED'>,
  position: Position,
  coachName: string,
  teammateName: string,
  teamName: string,
  rivalName: string
): DilemmaEvent {
  const ts = Date.now();
  const coachRole = Math.random() > 0.5 ? 'Offensive Coordinator' : 'Defensive Coordinator';
  const roleHeadline =
    era === 'HIGH_SCHOOL' ? 'Athletic Director' : era === 'COLLEGE' ? 'Boosters' : 'Owner';

  const authenticCommon: DilemmaEvent[] = [
    // Bye Week Dilemmas (LanguageUS lines 502-506)
    {
      id: `d_bye_1_${ts}`,
      title: 'BYE WEEK',
      category: 'TEAM_CULTURE',
      prompt: `It's your bye week. Do you want to spend some extra time focusing on the team or talking with the media?`,
      choices: [
        {
          id: 'focus_team',
          label: 'Team',
          summary: '+Teammates · +Morale · +XP',
          effects: { teammates: 8, morale: 6, xp: 40 },
          outcomeText: `Extra team walkthroughs sharpened chemistry with ${teammateName} and the ${teamName} locker room.`,
        },
        {
          id: 'focus_media',
          label: 'Media',
          summary: '+Fans · +Agent · +Morale',
          effects: { fans: 9, agent: 5, morale: 3 },
          outcomeText: `Your press appearances put ${teamName} all over local highlights and fired up the fans.`,
        },
      ],
    },
    {
      id: `d_bye_2_${ts}`,
      title: 'BYE WEEK',
      category: 'TEAM_CULTURE',
      prompt: `It's your bye week. You can spend some time discussing plans with the ${roleHeadline.toLowerCase()} or focus on getting the team ready for the next game?`,
      choices: [
        {
          id: 'focus_owner',
          label: roleHeadline,
          summary: '+Fans · +Coach Trust · +Cash',
          effects: { fans: 6, coach: 5, cash: era === 'HIGH_SCHOOL' ? 0 : 2500 },
          outcomeText: `Your leadership meeting impressed the ${roleHeadline.toLowerCase()} heading into the stretch run.`,
        },
        {
          id: 'focus_team',
          label: 'Team',
          summary: '+Teammates · +Condition · +XP',
          effects: { teammates: 7, condition: 5, xp: 45 },
          outcomeText: `The squad locked in on ${rivalName}'s film and looks fresh for kickoff.`,
        },
      ],
    },
    {
      id: `d_bye_3_${ts}`,
      title: 'BYE WEEK',
      category: 'MEDIA',
      prompt: `It's your bye week. You can spend some extra time talking with the media or working with your coaching staff?`,
      choices: [
        {
          id: 'focus_media',
          label: 'Media',
          summary: '+Fans · +Agent',
          effects: { fans: 10, agent: 6, coach: -2 },
          outcomeText: `Fans loved your candid bye-week interview.`,
        },
        {
          id: 'focus_coaches',
          label: 'Coaches',
          summary: '+Coach Trust · +XP',
          effects: { coach: 9, xp: 60 },
          outcomeText: `Coach ${coachName} expanded the playbook specifically around your ${position} reads.`,
        },
      ],
    },
    {
      id: `d_bye_4_${ts}`,
      title: 'BYE WEEK',
      category: 'CAREER',
      prompt: `It's your bye week. Do you want to spend some extra time training the team or working with your coaches?`,
      choices: [
        {
          id: 'focus_team',
          label: 'Team',
          summary: '+Teammates · +Morale',
          effects: { teammates: 8, morale: 7 },
          outcomeText: `The locker room rallied behind extra players-only drills.`,
        },
        {
          id: 'focus_coaches',
          label: 'Coaches',
          summary: '+Coach Trust · +XP',
          effects: { coach: 8, xp: 55 },
          outcomeText: `Coach ${coachName} praised your command of the weekly game plan.`,
        },
      ],
    },

    // Owner / Media / Coaches / Team Scheduling Clash (LanguageUS lines 693-699)
    {
      id: `d_owner_1_${ts}`,
      title: `${roleHeadline.toUpperCase()} MEETING`,
      category: 'MEDIA',
      prompt: `The ${roleHeadline.toLowerCase()} has invited you to a board meeting. It clashes with a media function.`,
      choices: [
        {
          id: 'meet_owner',
          label: `Meet ${roleHeadline}`,
          summary: '+Coach Trust · +Agent · -Fans',
          effects: { coach: 6, agent: 5, fans: -3 },
          outcomeText: `Leadership valued your presence in the room.`,
        },
        {
          id: 'meet_media',
          label: 'Meet Media',
          summary: '+Fans · +Morale · -Coach Trust',
          effects: { fans: 9, morale: 4, coach: -4 },
          outcomeText: `You packed the press scrum with highlight quotes for the fans.`,
        },
      ],
    },
    {
      id: `d_owner_2_${ts}`,
      title: `${roleHeadline.toUpperCase()} MEETING`,
      category: 'TEAM_CULTURE',
      prompt: `The ${roleHeadline.toLowerCase()} wants to discuss future plans with you. You were intending to hold a meeting with your coaching staff.`,
      choices: [
        {
          id: 'meet_owner',
          label: `Meet ${roleHeadline}`,
          summary: '+Fans · +Agent · -Coach Trust',
          effects: { fans: 6, agent: 6, coach: -4 },
          outcomeText: `Decision-makers see you as the face of ${teamName}.`,
        },
        {
          id: 'meet_coaches',
          label: 'Meet Coaches',
          summary: '+Coach Trust · +XP',
          effects: { coach: 9, xp: 50 },
          outcomeText: `Coach ${coachName} appreciated your commitment to scheme prep.`,
        },
      ],
    },

    // Coach vs Player Bust-Up (LanguageUS line 700)
    {
      id: `d_coach_bustup_${ts}`,
      title: 'COACH BUST-UP',
      category: 'LOCKER_ROOM',
      prompt: `Your ${coachRole} has had a major argument with ${teammateName}.`,
      choices: [
        {
          id: 'side_coach',
          label: 'Side With Coach',
          summary: '+Coach Trust · -Teammates',
          effects: { coach: 9, teammates: -7, morale: -2 },
          outcomeText: `Coach ${coachName} backed your stance, though ${teammateName} cooled off on you.`,
        },
        {
          id: 'side_player',
          label: 'Side With Player',
          summary: '+Teammates · +Morale · -Coach Trust',
          effects: { teammates: 10, morale: 5, coach: -8 },
          outcomeText: `The locker room rallied around you for having ${teammateName}'s back.`,
        },
      ],
    },

    // Rest Player Request (LanguageUS line 703)
    {
      id: `d_rest_player_${ts}`,
      title: 'REST PLAYER',
      category: 'TEAM_CULTURE',
      prompt: `"Hey ${position}, I'm feeling totally exhausted," ${teammateName} says. Should we back them asking Coach for rest before the next game?`,
      choices: [
        {
          id: 'rest_yes',
          label: 'Yes',
          summary: '+Teammates · +Condition · -Coach Trust',
          effects: { teammates: 8, condition: 8, morale: 4, coach: -4 },
          outcomeText: `${teammateName} recovered full legs for the long haul.`,
        },
        {
          id: 'rest_no',
          label: 'No',
          summary: '+Coach Trust · +XP · -Teammates',
          effects: { coach: 7, xp: 40, teammates: -5 },
          outcomeText: `Coach ${coachName} loved the no-days-off mentality.`,
        },
      ],
    },

    // Classic Retro Bowl Toxic / Random / Late / Rookie Dilemmas (LanguageUS lines 706-733)
    {
      id: `d_toxic_bar_${ts}`,
      title: 'TEAM NEWS',
      category: 'DISCIPLINE',
      prompt: `Footage has appeared on social media of ${teammateName} running up a huge tab the night before a game.`,
      choices: [
        {
          id: 'defend_player',
          label: 'Defend Player',
          summary: '+Teammates · +Morale · -Coach · -Fans',
          effects: { teammates: 9, morale: 5, coach: -7, fans: -4 },
          outcomeText: `You stood up for ${teammateName} publicly, keeping locker-room trust intact.`,
        },
        {
          id: 'criticise_player',
          label: 'Criticize Player',
          summary: '+Coach Trust · +Fans · -Teammates',
          effects: { coach: 8, fans: 6, teammates: -8 },
          outcomeText: `Coach ${coachName} and the fans respected your accountability message.`,
        },
      ],
    },
    {
      id: `d_toxic_hit_${ts}`,
      title: 'PRACTICE INCIDENT',
      category: 'DISCIPLINE',
      prompt: `${teammateName} made a very late hit on a player in training today.`,
      choices: [
        {
          id: 'ignore_fine',
          label: 'Ignore Fine',
          summary: '+Teammates · -Coach Trust',
          effects: { teammates: 7, morale: 3, coach: -6 },
          outcomeText: `You kept it in-house and smoothed things over at practice.`,
        },
        {
          id: 'fine_player',
          label: 'Fine Player',
          summary: '+Coach Trust · +Condition · -Teammates',
          effects: { coach: 8, condition: 4, teammates: -6 },
          outcomeText: `Practice intensity stayed clean and disciplined all week.`,
        },
      ],
    },
    {
      id: `d_random_curfew_${ts}`,
      title: 'CURFEW BROKEN',
      category: 'DISCIPLINE',
      prompt: `The team broke a curfew and were out all night! ${teammateName} was the ring leader.`,
      choices: [
        {
          id: 'fine_player',
          label: 'Fine Player',
          summary: '+Coach Trust · +Condition · -Teammates',
          effects: { coach: 8, condition: 5, teammates: -7 },
          outcomeText: `Leadership enforced the curfew before ${rivalName} week.`,
        },
        {
          id: 'criticise_team',
          label: 'Criticize Team',
          summary: '+Fans · +Coach Trust · -Morale',
          effects: { fans: 5, coach: 6, morale: -5 },
          outcomeText: `Your post-practice speech put every starter on notice.`,
        },
      ],
    },
    {
      id: `d_random_retrobowl_${ts}`,
      title: 'TEAM MEETING',
      category: 'LOCKER_ROOM',
      prompt: `You caught ${teammateName} playing Retro Bowl during a team meeting.`,
      choices: [
        {
          id: 'fine_player',
          label: 'Fine Player',
          summary: '+Coach Trust · +XP · -Teammates',
          effects: { coach: 7, xp: 45, teammates: -4 },
          outcomeText: `Phones stayed in lockers for the rest of ${rivalName} prep.`,
        },
        {
          id: 'praise_player',
          label: 'Praise Player',
          summary: '+Teammates · +Morale · +Fans · -Coach',
          effects: { teammates: 9, morale: 7, fans: 4, coach: -5 },
          outcomeText: `"Gotta respect a winning drive," you joked. The locker room loved it.`,
        },
      ],
    },
    {
      id: `d_late_meeting_${ts}`,
      title: 'LATE ARRIVAL',
      category: 'DISCIPLINE',
      prompt: `${teammateName} turned up late for a team meeting today.`,
      choices: [
        {
          id: 'ignore_fine',
          label: 'Ignore Fine',
          summary: '+Teammates · -Coach Trust',
          effects: { teammates: 6, coach: -5 },
          outcomeText: `${teammateName} owed you a coffee and extra film reps.`,
        },
        {
          id: 'fine_player',
          label: 'Fine Player',
          summary: '+Coach Trust · -Teammates',
          effects: { coach: 7, teammates: -5 },
          outcomeText: `Zero tardiness in the meeting room for the rest of the week.`,
        },
      ],
    },
    {
      id: `d_rookie_film_${ts}`,
      title: 'ROOKIE WATCH',
      category: 'LOCKER_ROOM',
      prompt: `Rookie ${teammateName} fell asleep while watching game film today.`,
      choices: [
        {
          id: 'ignore_fine',
          label: 'Ignore Fine',
          summary: '+Teammates · +Morale · -Coach',
          effects: { teammates: 6, morale: 4, coach: -4 },
          outcomeText: `You tossed a towel to wake the rookie up before Coach ${coachName} noticed.`,
        },
        {
          id: 'fine_player',
          label: 'Fine Player',
          summary: '+Coach Trust · +XP · -Teammates',
          effects: { coach: 6, xp: 40, teammates: -4 },
          outcomeText: `You made the rookie sit up front and chart ${rivalName}'s blitzes.`,
        },
      ],
    },
    {
      id: `d_rookie_social_${ts}`,
      title: 'SOCIAL MEDIA',
      category: 'MEDIA',
      prompt: `Rookie ${teammateName} has been making derogatory comments on social media regarding one of ${rivalName}'s players.`,
      choices: [
        {
          id: 'ignore_fine',
          label: 'Ignore Fine',
          summary: '+Fans · +Morale · -Coach',
          effects: { fans: 7, morale: 5, coach: -5 },
          outcomeText: `Rivalry week hype skyrocketed across the fanbase.`,
        },
        {
          id: 'fine_player',
          label: 'Fine Player',
          summary: '+Coach Trust · -Morale',
          effects: { coach: 8, morale: -2, teammates: -3 },
          outcomeText: `Coach ${coachName} praised you for shutting down bulletin-board material.`,
        },
      ],
    },
  ];

  const hsDilemmas: DilemmaEvent[] = [
    {
      id: `d_hs_gpa_${ts}`,
      title: 'ACADEMIC ELIGIBILITY',
      category: 'ACADEMICS',
      prompt: `Your midterm exams land right before ${rivalName}. Do you want to hit the library tonight or take extra 7-on-7 reps with Coach ${coachName}?`,
      choices: [
        {
          id: 'study_midterm',
          label: 'Study Midterm',
          summary: '+0.25 GPA · +Condition · -Coach',
          effects: { gpa: 0.25, condition: 4, agent: 5, coach: -2 },
          outcomeText: `You aced your exams and kept NCAA clearinghouse eligibility spotless.`,
        },
        {
          id: 'extra_reps',
          label: 'Extra Reps',
          summary: '+65 XP · +Coach · -0.15 GPA',
          effects: { xp: 65, coach: 6, gpa: -0.15, condition: -5 },
          outcomeText: `You looked sharp in 7-on-7 drills, though your midterm grade dipped.`,
        },
      ],
    },
    {
      id: `d_hs_combine_${ts}`,
      title: 'REGIONAL COMBINE',
      category: 'CAREER',
      prompt: `College scouts invited you to a showcase camp this weekend, clashing with Coach ${coachName}'s recovery lift.`,
      choices: [
        {
          id: 'go_camp',
          label: 'Go To Camp',
          summary: '+Fans · +Recruiting · -Condition',
          effects: { fans: 8, agent: 6, starBoost: 0.15, condition: -7, coach: -4 },
          outcomeText: `Scouts clocked your speed and boosted your recruiting stock!`,
        },
        {
          id: 'stay_squad',
          label: 'Stay With Team',
          summary: '+Coach · +Condition · +Teammates',
          effects: { coach: 7, condition: 8, teammates: 5 },
          outcomeText: `Coach ${coachName} told college recruiters you're an unselfish leader.`,
        },
      ],
    },
  ];

  const collegeDilemmas: DilemmaEvent[] = [
    {
      id: `d_col_nil_${ts}`,
      title: 'NIL COMMERCIAL',
      category: 'NIL_FINANCE',
      prompt: `A local sponsor offers $4,500 for an afternoon shoot—which clashes with Coach ${coachName}'s walkthrough.`,
      choices: [
        {
          id: 'take_nil',
          label: 'Take NIL Deal',
          summary: '+$4,500 · +Fans · -Coach',
          effects: { cash: 4500, fans: 7, coach: -6 },
          outcomeText: `The NIL check cleared right away and your ad ran before kickoff.`,
        },
        {
          id: 'attend_walkthrough',
          label: 'Walkthrough',
          summary: '+Coach · +XP · +Teammates',
          effects: { coach: 8, xp: 55, teammates: 5 },
          outcomeText: `Coach ${coachName} praised your focus on ${rivalName}.`,
        },
      ],
    },
    {
      id: `d_col_gpa_${ts}`,
      title: 'FINALS WEEK',
      category: 'ACADEMICS',
      prompt: `Your advisor warned that missing tonight's study hall could drop your GPA before bowl eligibility checks.`,
      choices: [
        {
          id: 'study_hall',
          label: 'Study Hall',
          summary: '+0.20 GPA · +Condition',
          effects: { gpa: 0.2, condition: 4, coach: -2 },
          outcomeText: `You kept your scholarship GPA comfortably above the line.`,
        },
        {
          id: 'film_room',
          label: 'Watch Film',
          summary: '+60 XP · +Coach · -0.12 GPA',
          effects: { xp: 60, coach: 6, gpa: -0.12 },
          outcomeText: `You spotted every coverage tell on ${rivalName}'s defense.`,
        },
      ],
    },
  ];

  const nflDilemmas: DilemmaEvent[] = [
    {
      id: `d_nfl_fine_${ts}`,
      title: 'LEAGUE FINE',
      category: 'DISCIPLINE',
      prompt: `The league fined you $10,000 for non-standard cleats during last Sunday's game.`,
      choices: [
        {
          id: 'pay_fine',
          label: 'Pay Fine',
          summary: '-$10,000 · +Coach Trust',
          effects: { cash: -10000, coach: 5, agent: 2 },
          outcomeText: `You paid the league fine quietly and kept focus on game day.`,
        },
        {
          id: 'appeal_fine',
          label: 'Post Online',
          summary: '+Fans · +Morale · -$10,000',
          effects: { cash: -10000, fans: 12, morale: 6, coach: -4 },
          outcomeText: `Your post went viral and ${teamName} fans backed your signature look.`,
        },
      ],
    },
    {
      id: `d_nfl_charity_${ts}`,
      title: 'CHARITY WORK',
      category: 'MEDIA',
      prompt: `Your agent arranged a local youth football clinic in ${teamName} on your off day.`,
      choices: [
        {
          id: 'host_clinic',
          label: 'Host Clinic',
          summary: '+Fans · +Morale · -Condition',
          effects: { fans: 12, agent: 6, morale: 8, condition: -4, cash: -2500 },
          outcomeText: `You featured on national news for your foundation's community work.`,
        },
        {
          id: 'rehab_day',
          label: 'Rehab Day',
          summary: '+12 Condition · +XP',
          effects: { condition: 12, xp: 30, fans: -2 },
          outcomeText: `Your legs feel 100% fresh heading into Sunday.`,
        },
      ],
    },
  ];

  const pool = [
    ...authenticCommon,
    ...(era === 'HIGH_SCHOOL' ? hsDilemmas : era === 'COLLEGE' ? collegeDilemmas : nflDilemmas),
  ];

  return pool[Math.floor(Math.random() * pool.length)];
}
