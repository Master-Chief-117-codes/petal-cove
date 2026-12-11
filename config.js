// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does a pink, bunny-filled island farm with her own pets feel cozy and personal enough that she wants to play "just one more day"?
// Date: 2026-12-10
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)

  // The note shown at the end of the lantern evening. {name} becomes the farmer's name.
  // Rewrite it in your own words: blank lines start a new paragraph.
  closing_note: 'Dear {name},\n\nThank you for filling Petal Cove with flowers, friends and bunnies. Dany, Khaleesi, Carti and Sesame think you are the best farmer in the whole world.\n\nThis little island was made just for you, with love.',

  // The little love notes hidden on the island. Rewrite them in your own words too.
  tree_carving: 'DL + PS',          // carved inside a heart on the blossom tree by the pond
  bottle_note: 'Summer loves you',  // the message in a bottle that washes up on the beach
  dany_note: 'Dear {name},\n\nYes, I stole your sock. No, I am not sorry. It smells like you, and you are my favorite person in the whole world.\n\nLove, Dany\n\nP.S. Someone loves you even more than I love socks.', // tucked in the first sock Dany steals

  // ---- The day -----------------------------------------------------------------------------
  day_seconds: { value: 240, min: 60, max: 900, step: 10 },      // real seconds from 6 AM to midnight
  wake_hour: { value: 6, min: 5, max: 9, step: 1 },               // hour you wake up
  late_wake_hour: { value: 7, min: 6, max: 10, step: 1 },         // hour you wake after staying up past midnight
  boat_hour: { value: 17, min: 12, max: 21, step: 1 },            // hour the evening boat docks
  celebration_hour: { value: 18, min: 14, max: 22, step: 1 },     // the lantern evening starts from this hour

  // ---- Moving ------------------------------------------------------------------------------
  walk_speed: { value: 4.4, min: 2, max: 8, step: 0.1 },          // tiles per second
  tiptoe_factor: { value: 0.45, min: 0.2, max: 1, step: 0.05 },   // Shift: tiptoe speed, as a share of walking

  // ---- Money and crops ---------------------------------------------------------------------
  start_coins: { value: 40, min: 0, max: 500, step: 5 },          // coins on day 1
  start_radish_seeds: { value: 6, min: 0, max: 20, step: 1 },     // Mochi's welcome seed packet
  welcome_radishes: { value: 3, min: 0, max: 6, step: 1 },        // ripe radishes waiting on day 1
  radish_seed_price: { value: 10, min: 1, max: 100, step: 1 },    // coins
  radish_sell: { value: 25, min: 1, max: 200, step: 1 },          // coins each
  radish_days: { value: 3, min: 1, max: 10, step: 1 },            // watered nights to ripen
  carrot_seed_price: { value: 20, min: 1, max: 100, step: 1 },
  carrot_sell: { value: 45, min: 1, max: 200, step: 1 },
  carrot_days: { value: 4, min: 1, max: 10, step: 1 },
  strawberry_seed_price: { value: 45, min: 1, max: 150, step: 1 },
  strawberry_sell: { value: 30, min: 1, max: 200, step: 1 },      // coins per picking
  strawberry_days: { value: 5, min: 1, max: 12, step: 1 },        // to the first berries
  strawberry_regrow_days: { value: 2, min: 1, max: 6, step: 1 },  // to the next berries
  tulip_seed_price: { value: 30, min: 1, max: 150, step: 1 },
  tulip_sell: { value: 65, min: 1, max: 300, step: 1 },
  tulip_days: { value: 5, min: 1, max: 12, step: 1 },
  shell_sell: { value: 15, min: 0, max: 100, step: 1 },           // coins per pink shell
  shells_per_day: { value: 4, min: 0, max: 12, step: 1 },         // shells washed up each morning

  // ---- The gentle goal: three farm upgrades ------------------------------------------------
  garden_cost: { value: 200, min: 0, max: 2000, step: 10 },       // the bigger garden
  hutch_cost: { value: 450, min: 0, max: 3000, step: 10 },        // the bunny hutch
  farmhouse_cost: { value: 800, min: 0, max: 5000, step: 10 },    // the pink farmhouse
  hutch_gift_min: { value: 1, min: 0, max: 6, step: 1 },          // seeds the hutch bunnies leave each morning
  hutch_gift_max: { value: 3, min: 0, max: 8, step: 1 },

  // ---- Neighbours --------------------------------------------------------------------------
  heart_points: { value: 20, min: 5, max: 60, step: 1 },          // friendship points per heart (5 hearts)
  talk_points: { value: 5, min: 0, max: 30, step: 1 },            // first chat of the day
  gift_loved: { value: 20, min: 0, max: 60, step: 1 },
  gift_liked: { value: 12, min: 0, max: 60, step: 1 },
  gift_okay: { value: 6, min: 0, max: 60, step: 1 },
  reward_hearts: { value: 3, min: 1, max: 5, step: 1 },           // hearts before a neighbour gives you a present
  pip_friend_bonus: { value: 0.1, min: 0, max: 0.5, step: 0.05 }, // extra share Pip pays once he is a friend

  // ---- Bunnies and pets --------------------------------------------------------------------
  bunny_count: { value: 9, min: 0, max: 20, step: 1 },            // wild bunnies on the island
  bunny_flee_tiles: { value: 2.2, min: 0.5, max: 5, step: 0.1 },  // how close you can walk before they hop off
  bunny_follow_seconds: { value: 30, min: 5, max: 120, step: 5 }, // a fed bunny follows you this long
  bunny_sneak_seconds: { value: 60, min: 10, max: 600, step: 10 }, // about how often a bunny creeps up on the garden
  // Their personalities
  carti_seek_seconds: { value: 30, min: 5, max: 180, step: 5 },   // about how often Carti comes over to ask for pets
  carti_pet_min: { value: 2, min: 1, max: 6, step: 1 },           // pets in a row before Carti has had enough: at least
  carti_pet_max: { value: 4, min: 1, max: 8, step: 1 },           // ...and at most
  carti_sulk_seconds: { value: 40, min: 5, max: 180, step: 5 },   // how long he ignores you after that
  sesame_meals_per_day: { value: 3, min: 1, max: 10, step: 1 },   // crops Sesame eats before she is too full to move
  sesame_follow_seconds: { value: 15, min: 0, max: 60, step: 1 }, // how long she trails after you, hoping for more
  sesame_bonk_chance: { value: 0.08, min: 0, max: 1, step: 0.01 },  // chance per second of walking that she bonks into something
  dany_snub_chance: { value: 0.3, min: 0, max: 1, step: 0.05 },   // chance Dany turns her nose up at a pat
  dany_sock_chance: { value: 0.4, min: 0, max: 1, step: 0.05 },   // chance each morning (from day 2) that she stole a sock
  dany_sock_seconds: { value: 45, min: 10, max: 300, step: 5 },   // how long she parades it outside before she hides it
  khal_guard_tiles: { value: 3, min: 1, max: 8, step: 0.5 },      // how close a neighbour gets before Khaleesi steps in
  khal_guard_cooldown: { value: 90, min: 5, max: 300, step: 5 },  // seconds before she barks at the same neighbour again
  khal_tag_along_seconds: { value: 30, min: 5, max: 300, step: 5 }, // about how long Khaleesi tags along before she wanders off
  khal_own_seconds: { value: 40, min: 0, max: 300, step: 5 },       // about how long she does her own thing before she comes back (0: she sticks by you all day)
  khal_nap_chance: { value: 0.4, min: 0, max: 1, step: 0.05 },      // chance her time off is a nap by her doghouse (otherwise she sniffs around)

  // ---- The little love notes (their words are at the top) ---------------------------------
  sock_note_day: { value: 2, min: 2, max: 14, step: 1 },          // the first morning Dany is sure to steal a sock, with her note inside
  bottle_day: { value: 3, min: 1, max: 14, step: 1 },             // the morning a message in a bottle washes up on the beach

  // ---- Playing on a phone (touch.js) ---------------------------------------------------------
  stick_deadzone: { value: 0.22, min: 0.05, max: 0.5, step: 0.01 },   // a push shorter than this share of the thumb stick does nothing
  stick_tiptoe: { value: 0.55, min: 0, max: 0.9, step: 0.05 },        // a push shorter than this share tiptoes (0: never)
  touch_repeat_delay: { value: 0.4, min: 0.15, max: 1, step: 0.05 },  // menus: seconds a held stick waits before it moves again
  touch_repeat_rate: { value: 0.13, min: 0.05, max: 0.5, step: 0.01 }, // menus: seconds between moves after that

  // ---- Look and sound ----------------------------------------------------------------------
  view_width: { value: 448, min: 384, max: 512, step: 8 },        // art pixels across the window: smaller is closer
  sway: { value: 1, min: 0, max: 3, step: 0.1 },                  // how much trees, flowers and grass move in the breeze
  vignette: { value: 0.2, min: 0, max: 0.6, step: 0.02 },         // the soft darkening at the edges of the view
  cloud_shadows: { value: 0.08, min: 0, max: 0.3, step: 0.01 },   // how dark the drifting cloud shadows are
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  music_volume: { value: 0.55, min: 0, max: 1, step: 0.05 },
  sfx_volume: { value: 0.8, min: 0, max: 1, step: 0.05 },
  text_speed: { value: 55, min: 10, max: 200, step: 5 },          // letters per second in chats
  petal_rate: { value: 1.4, min: 0, max: 6, step: 0.1 },          // petals drifting past, per second
  beam_seconds: { value: 9, min: 3, max: 30, step: 1 },           // one turn of the lighthouse beam
};
