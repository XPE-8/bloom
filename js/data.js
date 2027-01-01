/* ==========================================================================
   Bloom 2027 — Themes, Moods, Badges, Date Utilities & Default Data
   ========================================================================== */
(function () {
  const THEMES = [
    { id: 'olivia-cream', name: 'Guts Cream', desc: 'Editorial Plum & Natural Canvas', grad: 'linear-gradient(135deg,#fbf8f3,#e9dff2,#5e318d)' },
    { id: 'olivia-holiday', name: 'Holiday Cherry', desc: 'Ivory & Signature Crimson', grad: 'linear-gradient(135deg,#fdfaf6,#f4d4d8,#921a2c)' },
    { id: 'olivia-sour', name: 'Sour Lavender', desc: 'Lilac Mist & Royal Violet', grad: 'linear-gradient(135deg,#f5f0fb,#d6c0f0,#7439b5)' },
    { id: 'olivia-velvet', name: 'Velvet Starlight', desc: 'Deep Plum Dark Mode', grad: 'linear-gradient(135deg,#140921,#2a1444,#921a2c)' },
    { id: 'olivia-blush', name: 'Coquette Blush', desc: 'Soft Petal & Deep Berry', grad: 'linear-gradient(135deg,#fdf6f8,#f4cedc,#a62650)' },
    { id: 'linen', name: 'Warm Linen', desc: 'Cream & Botanical Sage', grad: 'linear-gradient(135deg,#faf6f0,#f1ebe3,#e9f0ec)' },
    { id: 'dusk', name: 'Dusk Glow', desc: 'Sunset Mauve & Apricot', grad: 'linear-gradient(135deg,#9f78b8,#d890aa,#f5c99c)' },
    { id: 'peach', name: 'Peach Mirage', desc: 'Apricot & Warm Rose', grad: 'linear-gradient(135deg,#ffe2cc,#f8b6bc,#f2d2ea)' },
    { id: 'cotton', name: 'Cotton Candy', desc: 'Sky Blue & Soft Pink', grad: 'linear-gradient(135deg,#c2e0ff,#e2ccf8,#ffc8e2)' },
    { id: 'wisteria', name: 'Wisteria Dream', desc: 'Iris Violet & Orchid', grad: 'linear-gradient(135deg,#dac8fa,#c9a8ee,#f0cde2)' },
    { id: 'nordic', name: 'Nordic Dawn', desc: 'Glacier & Pale Rose', grad: 'linear-gradient(135deg,#c8e2f4,#dce0f4,#f4d6e4)' },
    { id: 'bloom', name: 'Soft Lavender', desc: 'Cloud & Periwinkle', grad: 'linear-gradient(135deg,#f4f2fc,#ebe5f8,#f6edf4)' },
    { id: 'mint', name: 'Alpine Mint', desc: 'Glacier & Eucalyptus', grad: 'linear-gradient(135deg,#f0f7f4,#e0f0ea,#e8f1f8)' },
    { id: 'honeydew', name: 'Buttercream', desc: 'Honey & Warm Oat', grad: 'linear-gradient(135deg,#fcf7eb,#f7ead6,#f2ece3)' },
    { id: 'sakura', name: 'Sakura Mist', desc: 'Soft Petal & Blush', grad: 'linear-gradient(135deg,#fcf3f6,#f6e4ec,#f0ebf8)' },
    { id: 'ocean', name: 'Ocean Pearl', desc: 'Sea Mist & Slate Blue', grad: 'linear-gradient(135deg,#f0f6fb,#dfeef8,#e4f3f1)' },
    { id: 'aurora', name: 'Midnight Velvet', desc: 'Calm Dark Mode', grad: 'linear-gradient(135deg,#121521,#181c2e,#142228)' }
  ];

  const FONT_PAIRS = [
    { id: 'olivia', name: 'Olivia Editorial', desc: 'Instrument Serif + DM Sans', sample: 'Bloom 2027' },
    { id: 'holiday', name: 'Holiday Classic', desc: 'Playfair Display + DM Sans', sample: 'Dream of You' },
    { id: 'syne', name: 'Starry Bold', desc: 'Syne + DM Sans', sample: 'Main Character' },
    { id: 'fraunces', name: 'Cozy Serif', desc: 'Fraunces + DM Sans', sample: 'Soft Morning' },
    { id: 'mono', name: 'Stamped Tag', desc: 'Instrument Serif + Space Mono', sample: 'EDITION 01' }
  ];

  const CURRENCIES = {
    USD: '$', EUR: '€', GBP: '£', INR: '₹', JPY: '¥', CAD: 'CA$', AUD: 'A$'
  };

  const MOODS = [
    { id: 'bliss', label: 'Radiant', emoji: '✨', color: '#f6a8c6', score: 5 },
    { id: 'good', label: 'Good', emoji: '😊', color: '#7ed9b4', score: 4 },
    { id: 'calm', label: 'Calm', emoji: '😌', color: '#8cc5f8', score: 3 },
    { id: 'low', label: 'Low', emoji: '😕', color: '#c4b1ee', score: 2 },
    { id: 'stressed', label: 'Heavy', emoji: '🌧️', color: '#f2a885', score: 1 }
  ];

  const HABIT_PALETTES = {
    coral: { label: 'Coral', css: 'var(--pastel-coral)', swatch: '#ffb492' },
    amber: { label: 'Butter', css: 'var(--pastel-amber)', swatch: '#f9d47d' },
    mint: { label: 'Mint', css: 'var(--pastel-mint)', swatch: '#8ce0ba' },
    sky: { label: 'Sky', css: 'var(--pastel-sky)', swatch: '#92c7fb' },
    lavender: { label: 'Lavender', css: 'var(--pastel-lavender)', swatch: '#c5b0fa' },
    rose: { label: 'Rose', css: 'var(--pastel-rose)', swatch: '#f8b2d0' },
    sage: { label: 'Sage', css: 'var(--pastel-sage)', swatch: '#aad8a2' },
    peach: { label: 'Peach', css: 'var(--pastel-peach)', swatch: '#ffafa8' }
  };

  const BADGES = [
    { id: 'first_step', emoji: '🌱', name: 'First Step', desc: 'Complete your first daily habit', coins: 10 },
    { id: 'first_todo', emoji: '✓', name: 'Clean Start', desc: 'Complete your very first task', coins: 10 },
    { id: 'perfect_day', emoji: '🏔️', name: 'Summit Day', desc: 'Finish every habit on a single day', coins: 35 },
    { id: 'task_10', emoji: '⚡', name: 'Momentum 10', desc: 'Complete 10 total tasks', coins: 25 },
    { id: 'task_50', emoji: '🌟', name: 'Unstoppable 50', desc: 'Complete 50 total tasks', coins: 60 },
    { id: 'streak_7', emoji: '🔥', name: '7-Day Flame', desc: 'Reach a 7-day habit streak', coins: 30 },
    { id: 'streak_30', emoji: '👑', name: 'Month Legend', desc: 'Hold a 30-day streak', coins: 100 },
    { id: 'hydrated', emoji: '💧', name: 'Hydration Hero', desc: 'Hit your daily water glass goal', coins: 15 },
    { id: 'focus_pro', emoji: '🧘', name: 'Deep Flow', desc: 'Log 60+ focus minutes', coins: 25 },
    { id: 'chapter_5', emoji: '📚', name: 'Chapter Crusher', desc: 'Tick off 5 syllabus chapters', coins: 30 },
    { id: 'saver', emoji: '🪙', name: 'Coin Collector', desc: 'Fill a savings jar to 25%+', coins: 20 },
    { id: 'jar_full', emoji: '🏆', name: 'Golden Jar', desc: 'Reach 100% on a savings jar', coins: 50 },
    { id: 'creator', emoji: '🎬', name: 'Creator Flow', desc: 'Publish a content piece', coins: 25 },
    { id: 'journaler', emoji: '📖', name: 'Mindful Writer', desc: 'Write 3+ journal entries', coins: 20 },
    { id: 'diary_3', emoji: '💌', name: 'Secret Keeper', desc: 'Write 3+ Diary entries', coins: 20 },
    { id: 'vision_pin', emoji: '🖼️', name: 'Dream Curator', desc: 'Lock 3+ items on Vision Board', coins: 20 },
    { id: 'mood_7', emoji: '💜', name: 'Check-In Soul', desc: 'Log 7 days of mood check-ins', coins: 25 },
    { id: 'checkup_10', emoji: '🎯', name: 'Self-Aware', desc: 'Answer 10 task check-up prompts', coins: 30 },
    { id: 'chest_3', emoji: '🎁', name: 'Lucky Collector', desc: 'Claim 3 daily reward chests', coins: 25 },
    { id: 'treat_first', emoji: '🍓', name: 'Self-Rewarded', desc: 'Redeem your first real-life treat', coins: 15 }
  ];

  const DEFAULT_REWARD_SHOP = [
    { id: 'rw_break', emoji: '☁️', title: 'Guilt-free 30m break', cost: 20, desc: 'Unplug with zero guilt' },
    { id: 'rw_coffee', emoji: '🧋', title: 'Coffee / Iced Matcha treat', cost: 35, desc: 'Buy yourself your fave drink' },
    { id: 'rw_episode', emoji: '🎬', title: 'One comfort episode / movie', cost: 55, desc: 'Cozy screen time earned' },
    { id: 'rw_snack', emoji: '🍓', title: 'Sweet dessert or snack', cost: 40, desc: 'Celebrate the small wins' },
    { id: 'rw_sleep', emoji: '🛏️', title: 'Late sleep-in pass', cost: 80, desc: 'Rest well tomorrow morning' },
    { id: 'rw_wish', emoji: '🎀', title: 'Small wishlist splurge', cost: 140, desc: 'You earned something special' }
  ];

  const RANK_TITLES = [
    { minLevel: 1, title: 'Seedling' },
    { minLevel: 2, title: 'Daydreamer' },
    { minLevel: 3, title: 'Trailblazer' },
    { minLevel: 5, title: 'Momentum Maker' },
    { minLevel: 7, title: 'Starlight Climber' },
    { minLevel: 10, title: 'Summit Icon' },
    { minLevel: 15, title: '2027 Legend' }
  ];

  function rankFromLevel(level) {
    let cur = RANK_TITLES[0].title;
    for (const r of RANK_TITLES) if (level >= r.minLevel) cur = r.title;
    return cur;
  }

  const JOURNAL_PROMPTS = [
    'What small win made today feel lighter?',
    'What would make tomorrow 10% calmer and happier?',
    'Who or what brought you unexpected energy today?',
    'What are you proud of letting go of this week?',
    'Describe a quiet moment today you want to remember.',
    'If 2027 had a soundtrack right now, what song is playing?'
  ];

  const CLIMBER_QUOTES = [
    'Small steps still climb mountains!',
    'You are closer to the peak than yesterday.',
    'Every tick takes you higher ✨',
    'Slow pace, steady summit.',
    'Breathe in the alpine air 🏔️',
    'Progress > perfection, always!'
  ];

  const RESET_CHECKLIST_TEMPLATE = [
    'Review last month’s wins & favourite memories',
    'Check bank balance & update savings jars',
    'Tidy desktop, inbox & phone camera roll',
    'Audit habits — keep, tweak, or simplify',
    'Schedule key dates & rest days in Calendar',
    'Refresh Vision Board with new inspiration',
    'Pick top 3 intentions for next month'
  ];

  /* Date Helpers */
  function pad(n) { return String(n).padStart(2, '0'); }
  function dateKey(d = new Date()) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function parseKey(k) {
    const [y, m, d] = k.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  function addDays(key, delta) {
    const d = parseKey(key);
    d.setDate(d.getDate() + delta);
    return dateKey(d);
  }
  function formatLongDate(key) {
    const d = parseKey(key);
    return d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase();
  }
  function formatShortDate(key) {
    const d = parseKey(key);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
  function monthName(idx) {
    return new Date(2027, idx, 1).toLocaleDateString(undefined, { month: 'long' });
  }
  function uid(prefix = 'id') {
    return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;
  }
  function levelFromXP(xp) {
    // Smooth curve: 0 -> L1, 300 -> L2, 750 -> L3, 1350 -> L4, etc.
    let level = 1;
    let remaining = xp;
    let need = 300;
    while (remaining >= need) {
      remaining -= need;
      level++;
      need = Math.round(need * 1.28);
    }
    return { level, into: remaining, need, pct: Math.min(100, Math.round((remaining / need) * 100)) };
  }
  function escapeHTML(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* Create 100% Fresh, Clean, Empty 2027 State (Zero pre-filled sample data!) */
  function createDefaultState(answers = {}) {
    const paletteOrder = ['coral', 'amber', 'mint', 'sky', 'lavender', 'rose', 'sage', 'peach'];
    const habits = (answers.habits || []).filter((h) => String(h || '').trim()).map((h, i) => ({
      id: uid('h'),
      name: h.trim(),
      icon: ['🌿', '💧', '📖', '✨', '🧘', '🎯'][i % 6],
      color: paletteOrder[i % paletteOrder.length],
      category: 'Daily'
    }));
    const goals = (answers.goals || []).filter((g) => String(g || '').trim()).map((g, i) => ({
      id: uid('g'),
      title: g.trim(),
      category: 'Personal',
      quarter: `Q${(i % 4) + 1}`,
      color: ['#8ce0ba', '#f9d47d', '#ffb492'][i % 3],
      current: 0,
      target: 100,
      unit: '%',
      step: 5,
      deadline: '2027-12-31',
      notes: '',
      milestones: []
    }));

    return {
      version: 2,
      profile: {
        name: (answers.name || '').trim(),
        word: (answers.word || 'Bloom').trim(),
        avatarKey: 'bloom',
        hasCustomAvatar: false,
        onboarded: Boolean(answers.onboarded)
      },
      settings: {
        theme: answers.theme || 'olivia-cream',
        fontPair: answers.fontPair || 'olivia',
        useCustomColors: false,
        customAccent: '#5e318d',
        customBgCanvas: '#fbf8f3',
        customCardBg: '#ffffff',
        customTextColor: '#1c1029',
        customBg1: answers.bg1 || '#f5eefb',
        customBg2: answers.bg2 || '#f6e0e6',
        useCustomBg: Boolean(answers.bg1 && answers.bg2),
        hasCustomBgImage: false,
        customBgBlur: 6,
        customBgDim: 18,
        scene: 'auto', // auto | dawn | morning | afternoon | sunset | night
        season: 'auto', // auto | winter | spring | summer | autumn
        pet: 'auto', // auto | none | cat | fox | owl | shiba
        weather: 'none', // none | snow | sakura | rain | fireflies
        remindersEnabled: false,
        reminderHours: 2,
        privacyMode: false,
        lockPin: '',
        show3DPet: true,
        pet3dSpecies: 'cat',
        pet3dCoat: 'cream',
        pet3dAcc: 'crown',
        pet3dMinimized: false,
        soundEnabled: true,
        soundVolume: 0.65,
        taskCheckupPopup: true,
        reducedMotion: false,
        sidebarCompact: false,
        hiddenPages: [],
        currency: answers.currency || 'INR',
        weekStart: 'mon',
        waterGoal: 8,
        sleepGoal: 8,
        stepsGoal: 8000,
        activeMinsGoal: 30,
        workoutGoal: 3,
        focusGoalMins: 120,
        pomodoroFocusMins: 25,
        pomodoroBreakMins: 5,
        healthReminderWater: false,
        healthReminderMove: false,
        healthReminderSleep: false,
        monthlyContentGoal: 8
      },
      xp: 0,
      coins: 0,
      unlockedBadges: [],
      rewards: {
        shop: DEFAULT_REWARD_SHOP.map((r) => ({ ...r })),
        redeemed: [],
        lastChestDate: '',
        chestsClaimed: 0
      },
      checkups: [],       // Task completion quick check-up feelings log!
      habits,
      habitLogs: {},      // { 'YYYY-MM-DD': { [habitId]: true/false } }
      restDays: {},       // { 'YYYY-MM-DD': true } — Streak Freeze / Rest days!
      todos: {},          // { 'YYYY-MM-DD': [ { id, text, done, priority, tag, estimate, top3, subtasks } ] }
      recurringTodos: [], // [ { id, text, rule: 'daily'|'weekdays'|'weekly'|'monthly', priority, dayOfWeek, dayOfMonth } ]
      recurringLogs: {},  // { 'YYYY-MM-DD': { [rid]: true } }
      schedules: {},      // { 'YYYY-MM-DD': [ { id, slot, text, done } ] } (morning/afternoon/evening blocks!)
      weeklyReviews: {},  // { 'YYYY-MM-DD': { wins, improve, nextFocus } }
      moods: {},          // { 'YYYY-MM-DD': { mood, energy, highlight } }
      journals: {},       // { 'YYYY-MM-DD': { morning, evening, wins } }
      diaryEntries: [],   // Rich wholesome Diary entries with title, mood, weather, photo, gratitude, body!
      spotify: {
        activeUrl: '',
        favorites: [],
        clientId: 'bf4b32c8bdc84b5f8bf6be55502aded2'
      },
      petLife: {
        name: 'Mochi',
        birthDate: dateKey(),
        growthXp: 0,
        hunger: 78,
        happiness: 84,
        energy: 88,
        bond: 12,
        goldenTreats: 0,
        ownedProps: [],     // ['lights', 'plants', 'bookshelf', 'window', 'bed']
        activeProps: {},    // { lights: true, ... }
        lastCareTs: Date.now(),
        mealsToday: 0,
        lastMealDate: dateKey(),
        partner: null,
        kittens: [],
        log: []
      },
      timeCapsules: [],     // Sealed letters to future self!
      libraryItems: [],     // Books, Movies, Anime, Shows shelf!
      notes: [],            // Clean Notes & Brain-Dump cards!
      trips: [],            // User-defined 2027 trips & itineraries!
      people: [],           // Birthdays, check-ins & gift ideas!
      study: { subjects: [], playlists: [], tasks: [], sessions: [], notes: {} },
      events: [],         // [ { id, date, title, time, color, category, done } ]
      goals,
      healthLogs: {},     // { 'YYYY-MM-DD': { water, sleep, bedTime, wakeTime, sleepQuality, steps, activeMins, meals, mealNotes, medsDone, stressNote } }
      workouts: [],       // [ { id, date, type, duration } ]
      workoutPlan: { Mon: [], Tue: [], Wed: [], Thu: [], Fri: [], Sat: [], Sun: [] },
      mealPlan: { Mon: {}, Tue: {}, Wed: {}, Thu: {}, Fri: {}, Sat: {}, Sun: {} },
      meds: [],           // Optional [ { id, name, dose, time, enabled } ]
      healthJournal: [],  // Symptoms, appointments, doctor visit questions!
      soundMixes: [],     // Saved custom focus sound combinations
      groceries: [],
      savingsJars: [],    // User creates their own jars (amount, goal, name, emoji, optional linkedGoalId)
      activeJarId: null,
      transactions: [],
      subscriptions: [],
      budgets: {},        // User adds their own budget categories
      contentItems: [],
      visionItems: [],
      focusSessions: [],
      monthlyResets: {},
      lastActiveDate: dateKey()
    };
  }

  function createFreshState(answers = {}) {
    return createDefaultState({ ...answers, onboarded: true });
  }

  window.BloomData = {
    THEMES,
    FONT_PAIRS,
    CURRENCIES,
    MOODS,
    HABIT_PALETTES,
    BADGES,
    DEFAULT_REWARD_SHOP,
    RANK_TITLES,
    rankFromLevel,
    JOURNAL_PROMPTS,
    CLIMBER_QUOTES,
    RESET_CHECKLIST_TEMPLATE,
    dateKey,
    parseKey,
    addDays,
    formatLongDate,
    formatShortDate,
    monthName,
    uid,
    levelFromXP,
    escapeHTML,
    createDefaultState,
    createFreshState
  };
})();
