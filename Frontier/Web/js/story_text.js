'use strict';
/* story_text.js: the writing. Loaded just before levels.js. The world bible is STORY.md.

   How it works. Tables that hold text (LORE, INTRO, LANDMARKS, TOOLS, CREATURES, VILLAGERS...) are patched in place at load.
   Text built inside functions is swapped on its way to the screen: say(), banner(), toast(), floatText(), storyCards(),
   objective() and openPanel() are wrapped, and look the original words up in the tables below. An original line that is
   not in a table is shown unchanged, so nothing can go missing if another file's wording changes.
   STORY.keys lists every original line this file expects to find; tools/check_story.py reports any that no longer exist. */

const STORY = { keys: [] };
{
  const F = () => S.flags;
  /** How far the story has come: 0 start, 1-4 Stones mended, 5 Stones stolen, 6 blade in hand, 7 over. */
  const stage = STORY.stage = () => { const f = F(); return f.won ? 7 : S.tools.dawn ? 6 : f.stolen ? 5 : f.mountDone ? 4 : f.coastDone ? 3 : f.desertDone ? 2 : f.bossDead ? 1 : 0; };
  /** From a table keyed by stage, the entry for the latest stage reached. */
  const now = (t) => { let k = 0; const s = stage(); for (const q of Object.keys(t)) if (+q <= s && +q >= k) k = +q; return t[k]; };
  /** One line at a time from the current stage's list, in order. */
  const turn = (id, t) => { const l = now(t), f = F(), k = 'stn_' + id; f[k] = (f[k] || 0) + 1; return l[(f[k] - 1) % l.length]; };

  // =================================================================================================================
  // 1. Tables
  // =================================================================================================================

  // ---------- The legend at the fire (Odo is telling it) ----------
  [
    '"Five guardians kept this land: forest, desert, coast, mountains and sky. Each put its voice into a standing stone. While the Humming Stones hum, what goes away comes back. The tide. The thaw. The rain. The herd."',
    '"Sixty years ago something broke that, and a great many people died in one night. The guardians sang it to sleep behind a door in the northern mountains. We call it the Sleeper. Those who were there never liked to talk about it."',
    '"It took all five of them, and nobody has seen a guardian since. Then, a month ago, the Stones went sour. The animals hear it worst. Their eyes glow purple, and they attack whatever is in front of them."',
    '"The signs you saw in that canyon are cut into every Stone, so whatever hit you is part of this. Go and talk to Captain Maren when you can stand. You do not owe us anything. She is going to ask anyway."',
  ].forEach((t, i) => { if (INTRO[i]) INTRO[i].text = t; });

  // ---------- Notes, signs and tablets ----------
  const L = (id, text, title) => { if (!LORE[id]) return; LORE[id].text = text; if (title) LORE[id].title = title; };
  L('lookout', [
    'To whoever keeps the Stone after us: every spring, ring the four pillars around it in order, one to four. If the hum ever turns sour, do the same, and do not wait for spring.',
    'The numbers are painted on the pillars in ink that only shows under lantern light. Take the lantern from the chest.',
    'Stand back once you have rung them. The animals living near the Stone will not be themselves.',
    'It is ten minutes, once a year. Do it even in the years you are angry with him.   E.']);
  L('pond', [
    'The guardians set five Humming Stones: one in the forest, one in the desert, one on the coast, one in the mountains, and one in the sky above them.',
    'While the five hold one note, what goes out comes back: tide and thaw, seed and herd.',
    'Below that, newer and not so neatly cut: AND HE STAYS ASLEEP.']);
  L('bridge', [
    'CANYON BRIDGE. Closed by order of the camp captain until it is rebuilt.',
    'The ropes did not break. They were cut, cleanly, from this side.',
    'Scratched under the notice with a knife: M. IF YOU ARE OVER THERE, STAY BY THE WATER.']);
  L('bell', [
    'A plate on the frame reads: tuned to the forest Stone by E. and V., the year Rafe was born. When the Stone hums true, this bell rings sweet.',
    'Right now it rings flat and sour. The reeds all lean toward the north.']);
  L('oak', [
    'I lived in this tree for thirty years. The moths were shy then. Now their eyes glow purple and they fly north every evening.',
    'Every spring a woman went by to the Stone with a lantern. Later it was her daughter. Then a man with white hair, two years running. Then nobody.',
    'I should have gone myself, and I am too old now. I have left my crystal shards for someone who can.']);
  L('gate', [
    'NORTH PASS. This door is locked by the hum of the forest Stone.',
    'It will open when the Stone hums true again.',
    'The step is worn hollow on this side, by someone who came often and stood a long time.']);
  L('oasis', [
    'Stonekeeper rest stop. The Desert Stone stands south-west of here, past the red rocks.',
    'This Stone does not use numbers. Touch it and it plays a tune on its four pillars. Ring the pillars back in the same order.',
    'In the corner, small: road surveyed on foot by V. Water good. Company better.']);
  L('ruin', [
    'A carving of five tall stones in a ring. Under them, a person lies asleep.',
    'Someone came back later and cut over the figure to make it bigger. They gave it teeth.']);
  L('lodge', [
    'Stonekeeper lodge. The Mountain Stone stands south-east of here. It is the oldest of the five.',
    'If it ever freezes silent, ring all four of its pillars so that they sound together. Each one only rings for a few seconds, so be quick.',
    'Beside the tablet hangs a guest book. The last entry is sixty years old: Vane, surveyor. Cirrus, carrying the bags. One night. No return date given.']);
  L('door', [
    'A stone door as tall as a house, set into the mountain. Purple light leaks around its edges.',
    'You put your ear to it. Far inside, something enormous is breathing, slowly, like someone keeping watch.']);
  L('mire', [
    'Fenwick says the snappers used to stay in the deep water and bother nobody.',
    'Since the hum went sour they come right up to the boardwalks. Under the notice is a tally of days. It is a father\'s hand, and it counts since Wren last came home.']);

  // ---------- Places. Tamsin reads these aloud too ("What I saw: ..."), so each is a plain description ----------
  const place = {
    camp: 'Nine people and a fire. Rest here to heal and save', cairn: 'Two stone blocks, two empty slots', bridge: 'The bridge to the desert is down. The ropes were cut',
    lookout: 'An abandoned tower. The keepers left supplies', stone: 'It has hummed one note for longer than anyone can say. Now it is sour', oak: 'A giant tree behind a wall of thorns. Someone lived in it',
    overlook: 'A lookout over the mountains, and what is walking toward them', hut: 'A reed-cutter\'s house with two chairs and one cup out', bell: 'An old bell with no ringer. It rings by itself',
    oasis: 'Water, shade, a second campfire, and somebody\'s tent', ruin: 'Old walls half under the sand, with a carving on them', reed: 'Stilt huts and a fire in the Deep Swamp. People still live here',
    lodge: 'A shelter with a fire, and a guest book, at the end of the ridge road', mstone: 'The fourth Humming Stone, frozen silent', door: 'A huge stone door in the mountainside. Something behind it is breathing',
    trail: 'The canyon where your friends turned round and came back', ironjaw: 'Black iron on a rock in deep water, something lying on it, and half a boat', salt: 'A fishing village with no ships. They went out one night, sixty years ago',
    gull: 'A ship on the tidal flats. Its crew never left', city: 'Streets that were the lower town, until one night. Deep water all round them', cstone: 'On the lighthouse rock. The causeway only shows at low tide',
    cave8: 'A cave that smells of salt and old rope. Someone has been keeping it tidy', glass: 'Sand fused to glass, with ships stuck in it, a long way from any sea',
    skrest: 'A fire above the clouds, and somebody still tending it', skstone: 'The last Humming Stone, and the quietest',
  };
  LANDMARKS.forEach((l) => { if (place[l.id]) l.sub = place[l.id]; });
  const land = { forest: 'Old trees, close together. A lantern helps here', sand: 'Hot sand, red rock, and things that dig', coast: 'Wrecks, coral, and a tide that comes and goes', hollow: 'Pieces of the land, cut out and kept', pass: 'A narrow canyon, and the end of an old map',
    deep: 'Black water, fog, and people who chose to stay', vault: 'Five halls, one for each thing you have learned', snow: 'Snow, wolves, and the fourth Humming Stone' };
  BIOMES.forEach((b) => { if (land[b.id]) b.sub = land[b.id]; });

  // ---------- Things you carry ----------
  const tool = {
    lantern: 'A keeper\'s lantern. Lights dark places and shows hidden marks on stones and in the ground. Turn it on and off any time.',
    whistle: 'Carved by Fenwick. Moss Turtles walk to wherever you blow it. Marsh Snappers pop up, startled.',
    hook: 'Maren\'s own. Your swing now cuts through thorn walls.',
    shovel: 'Marl\'s spare. Digs up buried chests and buried cave mouths, wherever you see a sandy X.',
    bow: 'Left by a hunter who meant to come back. Shoots arrows in the direction you face. Arrows only grow in the mountains, or buy them from Mira.',
    flippers: 'Wren\'s work. Swim across calm deep water. You cannot fight while swimming, and the open sea is too rough.',
    dawn: 'The blade the guardians forged against their own seals. It opens the way to the Hollow, and it cuts deeper than any sword.',
  };
  Object.keys(tool).forEach((k) => { if (TOOLS[k]) TOOLS[k].desc = tool[k]; });
  if (ARMOR.gloves) ARMOR.gloves.desc = 'The Drowned Captain wore these the night the fleet went out. Every hit hurts half a heart less.';

  // ---------- Journal notes on the big creatures: who they were, then how to fight them ----------
  const beast = {
    briar: 'A giant boar with a farmer\'s notch cut in its left ear. It stood closest to the sour Stone. It charges, then throws a ring of thorns.',
    snapjaw: 'A huge Marsh Snapper that moved in under the Sunken Bell when the bell went flat. Its bite reaches far, and it sprays water when it snaps.',
    queen: 'She dug her nest against the Desert Stone to be near the hum, and then the hum changed. She bursts out of the sand with a ring of stingers, then fires aimed volleys while she is out.',
    alpha: 'She led her pack to the Mountain Stone for shelter and will not leave them. She leaps three times in a row and howls for more wolves when she is hurt.',
    captain: 'Master of the forty ships of Saltmere, and Odessa\'s grandfather. He leaps, throws a ring of harpoons and calls his crew. They still come when he calls.',
    admiral: 'He sailed at the head of the fleet and was the first to go under. He leaps, throws a ring of harpoons and calls his crew.',
    ironjaw: 'A snapper grown huge on an island of bog iron. It once took a boat out from under an apprentice. Its bite ring is wide. Step out, then strike while it is up.',
    shade: 'Vane tried to fill his quiet place with people. This is as close as he got. It walks straight at you and swings.',
    vane: 'A mapmaker who lost his son to the tide and set out to stop it. He vanishes, strikes where you stand and fills the air with dark fire.',
    treant: 'The keepers planted it beside the Stone. When the note began to fail it wrapped its roots around what was left and held on. Its roots come up where you stand, and it throws rings of thorns.',
    centi: 'Built to dig these halls, and never told they were finished. Its plates turn any blade. Light a bomb pod and lure it over the blast, then strike while the armor is off.',
    abyss: 'It came up from the deep the night the tide did not turn, and it has had no tide to go home on. Its arms strike where you are, where you are going, and sometimes nowhere near. Hit the head when it rises at the edge of the island.',
    yeti: 'He came in out of the snow one winter to listen to the Stone, and it would not let him sleep. He swings his club in threes. Roll out of each ring, then strike while he catches his breath.',
    hawk: 'It nests where the whale used to sleep, and drives off anything that comes near the empty place. It dives across the whole arena. Step off the line, or it will carry you over the edge. Strike when it lands to rest.',
  };
  Object.keys(beast).forEach((k) => { if (CREATURES[k]) CREATURES[k].note = beast[k]; });

  // =================================================================================================================
  // 2. The people. Lines are keyed by the stage they start at.
  // =================================================================================================================

  // ---------- Villagers of Base Camp ----------
  const VL = {
    v1: { // Hale: raised Burr by hand; Tamsin's father; says little and means it
      0: ['My boars used to eat out of my hand. Now their eyes glow and they charge anything that moves. They are not bad animals. They are hurting.',
        'Cut the tall grass and you will find healing herbs. Odo turns two of them into a tonic.',
        'My biggest walked off north the first week. Burr. I raised him on a bottle in my kitchen. If you meet him, mind yourself.',
        'If you have spare herbs or resin, Mira at the trading post pays coins for them.'],
      1: ['Three of them came back to the fence last night and stood there. I left the gate open. We will see.',
        'Tamsin is my girl. She has not told me about the pass. I have not asked. I put an extra egg on her plate.',
        'Cut the tall grass and you will find healing herbs. Odo turns two of them into a tonic.'],
      3: ['Seven at the fence now. One of them let me touch her nose.',
        'Tamsin came by and mended the trough. She talked the whole time. I did not follow half of it. It was a good morning.',
        'I am building the sty bigger than I need. You have to build for what you hope.'],
      5: ['They are walking north again. All of them, in a line. I stood in the gate and they went round me.',
        'I do not blame you for it, if you were wondering. You are the one who got them home the first time.'],
      7: ['All home. Even the old sow, and she never liked me.',
        'There is a new litter. The runt has Burr\'s ears. I have not cut a notch in him. I do not think I will this time.',
        'Tamsin is teaching me to read her maps. I am slow. She is patient. She did not get that from me.'],
    },
    v2: { // Ina: left Ardley with Pip on her back; the only one here who knew the explorer's home
      0: ['That coat is Ardley weave. I would know it anywhere. I left the year before the river stopped, with Pip on my back.',
        'They told me somebody stayed until the last house was empty, and went round and shut all the doors. Was that you?',
        'At night you can see little sparkles in the ground out there. Bram says the keepers buried supplies under hidden marks. A lantern shows them.',
        'Rest at the fire before a long walk. You wake up healed, and your progress is saved.'],
      1: ['The dough rose this morning. First time in a month. I stood and looked at it like a fool.',
        'I had the mill cottage in Ardley, by the second step. You could hear the river from the bed.',
        'Pip has asked me nine times today if you are back yet. Rest at the fire so I can say yes.'],
      3: ['I bake for ten and there is always a loaf over. I leave it by the fire. It is for whoever comes in last.',
        'Jory took his cap off at my table yesterday. I have never seen the top of his head before. I did not say anything.'],
      5: ['The bread is flat again. It does not matter. We will eat it flat.',
        'Pip is sleeping in my bed. I said it was for the cold.',
        'You shut those doors because someone had to, and you did it properly. This is the same. Go and do it properly.'],
      7: ['The Ardle is up to the second step of the mill, the carter says. Loud enough to keep you awake.',
        'People are going back. I have not decided. Pip has friends here now, and I have an oven that likes me.',
        'If you do go down to Ardley, open the doors, would you? All of them. Let it air.'],
    },
    v3: { // Pip: wants to be let out; asks what the adults will not
      0: ['I saw a turtle THIS big in the marsh!',
        'Tamsin says if you dodge when a boar charges, it runs into a tree.',
        'Is it true there is a giant asleep under the mountains? Bram says yes. Mum says do not ask Bram things.',
        'There is a stone ring a long way north-east of here, off the marsh road, with a horn in it. Tamsin says blowing it starts a fight. I am not allowed.'],
      1: ['I can hear the Stone if I lie flat. It sounds like when Mum hums and does not know she is doing it.',
        'What was it like up there? Tell it slowly. I am not allowed past the well.',
        'If you go to the stone ring with the horn, north-east off the marsh road, tell me who was in it.'],
      3: ['Mum lets me go as far as the gate now. It is a good gate.',
        'Jory says there is a boy in Saltmere who counts the sea. I want to write to him. How do you spell Saltmere?'],
      5: ['Mum is baking in the middle of the night. Is it bad? You can say. Nobody else will say.',
        'You came back last time. So.'],
      7: ['Bram says the Sleeper was his grandfather. I said that was sad and he said yes, it was. Then he let me colour in the sea.',
        'Finn wrote back! He says the water stays out two minutes longer than it used to. He is very serious.',
        'I have been past the gate. It is mostly more grass. I loved it.'],
    },
    v4: { // Jory: five years old when the Gull sailed with his father aboard; has minded the cap ever since
      0: ['The bell in the marsh used to ring sweet. Now it sounds like a cracked pot.',
        'Something huge lives under that bell. It took my whole net in one bite. We call it Old Snapjaw.',
        'Carry a reed whistle in the marsh. Snappers hate the sound, and it makes them pop up.',
        'I was born by the sea. I fish ponds now. A pond has never surprised anybody.'],
      1: ['The bell rang sweet at dawn. I took my cap off. I do not know why.',
        'Carry a reed whistle in the marsh. Snappers hate the sound, and it makes them pop up.',
        'The cap? It is not mine. I am minding it.'],
      3: ['I have been thinking I might walk down to Saltmere. Only to look. Sixty years is a long time to be cross with some water.',
        'Mira wants me to carry a letter to her sister, if I go. She has asked me twice and then said it was not important.'],
      5: ['The bell has stopped. Not sour. Stopped. I did not know it could do that.',
        'If you see the sea from wherever he has put it, tell me if it is moving.'],
      7: ['I stood on the flats with my boots off. The tide came in and I walked back up the beach ahead of it, like anybody.',
        'The Gull is only wood now. I sat with her a while. I left the cap on the rail.',
        'Odessa is building a ship. She asked if I could still tie a bowline. I tied her one behind my back.'],
    },
  };
  const VQ = {
    v1: ['Wild or not, my boars are hurting. Could you bring me 6 healing herbs for them? I will pay.', 'Bless you. I will put it in the trough and stand well back. Here, 20 coins.'],
    v2: ['My oven fire keeps dying. Bring me 4 pine resin and I will bake you travel bread, so you can carry one more tonic.', 'That will burn all week. Here is your bread, wrapped for the road. You can carry one more tonic now.'],
    v3: ['If you win at the stone ring with the horn, I will give you my lucky crystal. I found it in the well. It is the best thing I have.', 'You won? Then it is yours. No, take it. A promise is a promise. I have looked at it a lot already.'],
    v4: ['Get rid of Old Snapjaw under the Sunken Bell and my savings are yours. I mean it. I was only saving to feel better.', 'Gone? Truly? Here, 40 coins. I am going to go and sit by that bell with a line in the water all afternoon.'],
  };
  Object.keys(VQ).forEach((k) => { const v = VILLAGERS[k]; if (!v) return; v.lines = VL[k][0]; if (v.quest) { v.quest.ask = VQ[k][0]; v.quest.thanks = VQ[k][1]; } });

  // ---------- People elsewhere who talk one line at a time ----------
  const AMB = {
    odessa: ['Odessa the Shipwright', {
      0: ['Welcome to Saltmere. We had forty ships once. One night, sixty years ago, the tide did not turn. It just kept coming. They sailed out to hold the lighthouse, and the sea kept every one.',
        'The crews still walk the flats at low tide. Knock one down and it gets up again unless you break the bones. Be quick about it. They were somebody\'s.',
        'The seal on the Stone took three keys. One went down with the Gull, south on the flats. One is in the Sunken City, behind deep water. The Captain buried the third under an X on the south beach.',
        'The Captain himself is in the Coral Crypt, north of here. If you ever put him to rest, come and tell me.',
        'Watch the tide. When the water turns, get off the flats. It will throw you back on the sand, and not gently.',
        'We teach every child here the same thing. Read the water, read it twice. There was a mapmaker\'s boy, before my time, who read it once.',
        'I am a shipwright. I have never launched a ship. I mend doors, mostly.'],
      3: ['The flats were empty this morning. Only sand and birds. I walked right across them in my good shoes.',
        'I have taken the covers off the slip. The timber is still sound. My grandmother must have oiled it every year and never said.',
        'Finn has asked me what a launching is like. I had to say I did not know.'],
      5: ['The sea has stopped, out there. No waves. It looks like a picture of itself. Finn will not look at it.',
        'Finish it. I have half a ship on the slip and I need somewhere to put her.'],
      7: ['We launch in spring. One ship. It is a start.',
        'I have called her the Rafe. Some people were angry. I want every child who sees that name to ask who he was, and then read the water twice.',
        'Your fisherman turned up. He ties a better knot than anyone I have. He says he is only visiting. He has said so for a week.'],
    }],
    finn: ['Finn', {
      0: ['The lighthouse still turns and nobody is in it! I checked. Well. I looked from far away.',
        'You can only walk to the lighthouse when the tide is out. I counted. The water stays out longer than it stays in.',
        'Something big is wrapped around the lighthouse rock. At night you can hear it breathe.',
        'Nella sells arrows. She says they are for fish. Nobody shoots fish.',
        'I count the tide every day and write it on the wall. Odessa says that is a good thing to know. She looks sad when she says it.'],
      3: ['The lamp stopped flickering! I have been watching it four nights. I am very tired.',
        'I walked out to the lighthouse and back. I read the water twice first. Odessa counted out loud the whole time.'],
      5: ['I do not have a number for today. It did not go in and it did not go out.',
        'I wrote down a zero. I do not like it.'],
      7: ['It is moving again! It was late, but it is catching up. I have the numbers if you want to see.',
        'Odessa says I can keep the lighthouse when I am ten. I am eight. That is hardly any time.',
        'Somebody called Pip wrote to me. Do you know Pip? Is Pip all right?'],
    }],
    cirrus: ['Old Cirrus', {
      0: ['A climber. Forgive me, I have not had to use my voice since the door shut. Rest at my fire. It is the only one up here.',
        'Mind the gusts on the cloud bridges. Wait for the wind to drop, then cross. Your arrows drift in it too.',
        'The crystal sentries turn every blow from the front. The stormcallers stand on rocks no bridge reaches. That is what a bow is for.',
        'If the ground under you goes dark, move. The owl makes no sound at all.',
        'There used to be a whale in these clouds, as long as an island. It sang to the Stone. I still look for it.',
        'I came up here carrying someone\'s bags. A surveyor. He told me to wait by the fire, he would not be an hour. Then the door shut. I was seventeen.',
        'What year is it, down there? No. Do not tell me yet.'],
      5: ['Gather your breath here if you need to. The fire is still good. I have kept it in for sixty years, I can manage one more night.',
        'He was kind, you know. He carried the heavy bag himself and gave me the one with the pens in it. I am not excusing it. I only want one person to know both.'],
      7: ['Listen. No, up. There. It came back this morning, and it sang, and I sat down where I was and wept like a child.',
        'All those years I heard breathing through the door at night and thought it was him. It was the whale, keeping watch.',
        'I could go down now. The door is open. I have packed twice.',
        'I still have his pens. Would the grandson like them? Would you ask?'],
    }],
  };
  const REEDHAVEN = {
    0: ['Welcome to Reedhaven. Few come this deep. Rest at our fire; you can travel between fires you have rested at.',
      'Mind the Bog Toads. Watch for the ring on the ground and step out of it before they land.',
      'South-east of here the ground drips into a hole we call the Slime Den. Whatever you cut down there comes back as two.',
      'Bring me 3 marsh reeds and I will boil you a tonic, any time your pouch has room.',
      'I came here for one winter, because there was fever and nobody else was coming. That was five winters ago.'],
    3: ['The fever is down to two houses. I slept a whole night. I woke up frightened, it was so quiet.',
      'Bring me 3 marsh reeds and I will boil you a tonic, any time your pouch has room.',
      'If you pass my father\'s hut, tell him I am eating. He will ask what. Say fish.'],
    5: ['It is in four houses again since the sky went wrong. I have stopped counting on anything I cannot boil.',
      'Bring me 3 marsh reeds and I will boil you a tonic, any time your pouch has room.'],
    7: ['No fever. None. I keep washing cups that are already clean.',
      'I walked home on Sunday. He had two cups out. I think he has had two cups out for five years.',
      'Bring me 3 marsh reeds and I will boil you a tonic, any time your pouch has room.'],
  };
  const MARL = {
    0: ['Dig wherever you see a sandy X. And there is a big hollow mound out in the Far Dunes, east through the gap in the cliffs. I never dared open it.',
      'She will be telling herself she did wrong, cutting that bridge. I counted nineteen scorpions go over it the night before. Tell her nineteen.',
      'I sleep with my back to the water. Nothing comes at you out of an oasis.'],
    3: ['Dig wherever you see a sandy X. The big hollow mound is out in the Far Dunes, east through the gap in the cliffs.',
      'I got as far as the bridge last night. I stood on it. It is a good bridge. I will go all the way across when I have something to bring her.'],
    5: ['The dust has stopped falling. It is just hanging there. I do not dig in that.',
      'If my sister asks, I am coming home when this is done. If she does not ask, tell her anyway.'],
    7: ['I went up to camp. She hit me on the arm, and then she cooked. I have come back for my tools, that is all.',
      'Dig wherever you see a sandy X. There is always one more. I used to think that was the sad part.'],
  };

  // ---------- Scenes: each happens once, the first time you talk to someone after the moment has come ----------
  // Listed latest first. `then` runs after the last line.
  const shop = () => openShop(), work = () => openWorkshop();
  const SCENES = {
    maren: ['Captain Maren', [
      ['won', () => F().won, ['Sit down before you fall down.', 'I counted heads this morning, out of habit. Nine, and Marl makes ten.', 'Then I put you down as eleven. You can tell me if that is wrong. You do not have to tell me today.']],
      ['dawn', () => S.tools.dawn, ['That is a strange light to carry into my camp.', 'I have sent a lot of people a lot of places, and I always say the same thing. I said it to my brother. Come back.', 'The black gate is behind the altar in the Vault. Go when you are ready. Come back.']],
      ['theft', () => F().revealed, ['All five. I see.', 'Listen to me. You did every single thing we asked of you, and you did it well, and that is how he got them. Do not carry that around as a mistake. It is not one.', 'Hollow Pass is open again, south-east of camp. Whatever that voice told you is behind the shrine, go and get it.', 'And see Bram before you go. He has stopped drawing.']],
      ['marl', () => F().reported && F().metMarl, ['You saw him? With your own eyes?', 'Digging. Of course he is digging.', 'Every morning for a month I have looked across that canyon and then counted us, and got nine, and told myself nine was the right answer.', 'Ten, then. Thank you.']],
      ['bridge', () => F().reported && F().bridgeFixed && !F().metMarl, ['So it is up again. I gave the order to cut it, you know. The scorpions were coming over in the dark.', 'My brother was on the other side. Marl. He digs. If he is anywhere, he is at the Palm Oasis, in the south-east.', 'If you see him you need not give him any message. Just come back and tell me you saw him.']],
    ]],
    bram: ['Bram the Mapmaker', [
      ['won', () => F().won, () => (F().st_bram_theft ? ['Is that his? May I?'] : ['Vane. So that was the name. It was my grandfather\'s, too. My mother told it to me once, the week she died.', 'All my life I have been drawing a monster under that mountain. And every spring my grandmother went up there and sang her husband back to sleep.', 'Is that his? May I?']).concat(['It is the same hand as my map. Look at the sevens. My mother made her sevens like that. So do I.',
        'There is something on the back. Heights, marked off against a door frame. Rafe, and Lise. Lise was my mother.',
        'They stop the year Rafe died. Both of them. She went on growing, and he never wrote it down.',
        'I went up to the Stone this morning and rang the pillars. One, two, three, four. It takes ten minutes. I will go again in spring.'])],
      ['theft', () => F().revealed, ['They say it was a man. Did he have a name?', 'Vane. You are sure he said Vane.', 'That is my grandfather. My mother told me his name once, the week she died, so that somebody would have it.',
        'There was a son, Rafe. He drowned on the flats at Saltmere at nineteen, on a tide that came in exactly when the tables said it would. And my grandfather went out to make it stop.',
        'All my life I have been drawing a monster under that mountain. And every spring my grandmother went up there and sang her husband back to sleep.',
        'I am fifty-nine. He must look younger than I do.',
        'If there is anything of him left to bring home, I would like to meet him. If there is not, do not hold back on my account. I have been sitting here making sure I mean that, and I do.']],
    ]],
    tamsin: ['Tamsin the Scout', [
      ['won', () => F().won, ['I went to the end of Hollow Pass yesterday. On my own. I sat against that warm stone until it got dark.', 'Then I walked home. Walked.']],
      ['theft', () => F().revealed, ['Maren says I am needed here. I want you to know that I asked to come.', 'I ran once. I know what my feet do now. They stop, and they turn round. That is worth knowing about yourself.']],
    ]],
    odo: ['Odo the Tinker', [
      ['won', () => F().won, ['The bridge is still up. I go and look at it most mornings. It just stands there.', 'I shall have to learn a new end to that story. Sit with me some evening and help me get it right.'], work],
      ['theft', () => F().revealed, ['I told you that story by the fire as if it were a story. I did not know it had a man in it.', 'Let me see your blade. Give me something to do with my hands.'], work],
      ['bog', () => S.up.bog, ['Where did you get that edge? That is bog iron, folded the whole length. Only one person folds it like that.', 'I was Garrick\'s apprentice. A snapper took my boat, with me in it, and I swam home and never went back. I never even returned the tongs.', 'He still talks about the boat? Not about me? Then I will write to him. I will send the tongs.'], work],
      ['bridge', () => F().reported && !F().bridgeFixed && F().metOdo, ['Maren wants the Canyon Bridge back. I built the first one. It took me a summer. Then she asked me to cut it, and it took a minute.', 'Bring me 6 pine resin, 6 marsh reeds and 25 coins. I will build it better. I would like this one to stay up.'], work],
    ]],
    mira: ['Mira the Trader', [
      ['won', () => F().won, ['Nella wrote. One page, nearly all of it prices.', 'She signed it with what I used to call her when we were small. I have read the prices eleven times.'], shop],
      ['theft', () => F().revealed, ['I paid for that trip into the pass. Bram had the map and I had the money. If I had told him no, you would be somebody else\'s hired guide by now, and in one piece.', 'I am glad I did not say no. I wanted to tell you that while I had the chance. Now buy something.'], shop],
      ['salt', () => S.found.salt && F().metMira, ['You have been to Saltmere. Then you have met my sister, at the stall.', 'She stayed to sell rope in a town with no ships. I told her it was foolish, and I left, and that was six years ago.', 'Did she ask about me? No. Do not tell me. Have a look at the stock.'], shop],
    ]],
    nella: ['Nella the Trader', [
      ['won', () => F().won, ['I sold forty yards of rope this morning. For a ship. An actual ship.', 'My sister said there would never be another one here. I have written to tell her. I put it under the prices so she would not think I was gloating.'], shop],
      ['met', () => 1, ['Tonics, resin, arrows. The arrows are for fish, before you ask.', 'You are from the camp? There is a trader there. Dark hair, talks fast, counts everything twice. If she asks, I am doing very well.'], shop],
    ]],
    v1: ['Hale the Farmer', [
      ['burr', () => F().lab0 || F().bossDead, ['They say there was a boar by the Stone. A big one. Was there a notch in the left ear?', 'I cut that notch when he was a week old. He slept in a drawer.', 'No, do not be sorry. He would not have known me either, by then. I am glad it was somebody who would come and look me in the face.']],
    ]],
    v2: ['Ina the Baker', [
      ['won', () => F().won, ['The carter is back. He could not cross at Ardley. He had to go round by the bridge, because the river was too high.', 'Too high! I made him say it twice.', 'There is bread by the fire. It is the one I leave for whoever comes in last. That is you.']],
      ['theft', () => F().stolen, ['The carter came through again. The ford at Ardley is dry. It ran for eleven days.', 'Eleven days is not nothing. I want you to know I think that. But I would like it back.']],
      ['river', () => F().mountDone, ['A carter came up from the south this morning. He had mud on his wheels from the ford at Ardley.', 'Mud. Do you understand me? The snow is melting up there and it is coming down where it is supposed to. There is water in our river.']],
    ]],
    v4: ['Jory the Fisher', [
      ['gull', () => F().coastDone, ['They say the crews on the flats have lain down. All of them? The Gull as well?', 'My father was a deckhand on the Gull. I was five. He put his cap on my head and told me to mind it until he got back.', 'Well. I have minded it.']],
    ]],
    odessa: ['Odessa the Shipwright', [
      ['theft', () => F().revealed, ['Vane. The mapmaker. He lodged in my grandmother\'s house. She said he paid a week ahead and mended the gate.', 'It was his boy who drowned. And he lifted the Stone to make the sea stand still, and it did not stand still, and my grandfather took forty ships out into it.', 'I have hated whoever did that for my whole life. Now you tell me he was grieving. I do not know where I am supposed to put that.']],
    ]],
    cirrus: ['Old Cirrus', [
      ['theft', () => F().stolen, ['He came past my fire. The same coat. The same boots. He has not aged a day.', 'He asked me, very politely, whether I had seen his assistant. A young person, with a bag of pens.', 'I said no. I did not know how to tell him that it was me.']],
    ]],
    wren: ['Wren the Herbalist', [
      ['whistle', () => S.tools.whistle && S.tools.flippers, ['That is one of my father\'s whistles. He cuts the mouthpiece a little crooked. He always says he will fix it.', 'We had words when I left. He said it was too far. It is exactly as far as he said. If you go by, you might tell him that.']],
    ]],
    garrick: ['Garrick the Bogsmith', [
      ['won', () => F().won && S.up.bog, ['A parcel came. My good tongs, oiled, in a clean cloth. Twenty-six years late.', 'There was a letter as well. I am working up to the letter.']],
    ]],
    fenwick: ['Fenwick', [
      ['won', () => F().won && S.tools.whistle, ['She came home on Sunday. Wren. She stayed to supper.', 'I had a great deal ready to say. I have had it ready for five years. Then she sat down and I asked if she wanted salt.']],
    ]],
  };
  /** The scene someone is waiting to play, if any. Playing one also retires the older ones it has overtaken. */
  const scene = (who) => {
    const q = SCENES[who]; if (!q) return null;
    const f = F(), due = q[1].filter((s) => !f['st_' + who + '_' + s[0]] && s[1]());
    if (!due.length) return null;
    return { name: q[0], pages: typeof due[0][2] === 'function' ? due[0][2]() : due[0][2], play: () => { q[1].slice(q[1].indexOf(due[0])).forEach((s) => { if (s[1]()) f['st_' + who + '_' + s[0]] = 1; }); saveState(); }, then: due[0][3] };
  };
  STORY.scenes = SCENES; STORY.villagers = VL; STORY.ambient = AMB;

  const talk0 = talk;
  talk = function (who) {
    const f = F();
    const first = (who === 'maren' && f.bossDead && !f.reported) || (who === 'odessa' && f.dead_captain && !f.odessaPaid) || (who === 'fenwick' && !S.tools.whistle); // business before talk
    const sc = first ? null : scene(who);
    if (sc) { sc.play(); return say(sc.name, sc.pages, sc.then); }
    if (AMB[who] && !first) return say(AMB[who][0], [turn(who, AMB[who][1])]);
    if (VL[who]) VILLAGERS[who].lines = now(VL[who]);
    return talk0(who);
  };

  // ---------- What Maren tells you to do next ----------
  marenHint = function () {
    const f = F();
    return !S.tools.lantern ? 'Take the north trail into the forest. The Old Watchtower is at the end of it, and the lantern is in a chest there.'
      : !f.stoneSolved ? (sealLeft('forest') ? 'The Humming Stone is east of the Watchtower, and it is sealed. You need ' + sealLeft('forest') + ' more keystone' + (sealLeft('forest') === 1 ? '' : 's') + '. ' + SEALS.forest.where + '.'
        : 'The Humming Stone is east of the Watchtower. Turn your lantern on near its four pillars to see the numbers, then ring them one to four.')
      : !f.bossDead ? (f.lab0 ? 'So the trouble is underneath. Go down the stair beside the Humming Stone. Take tonics, and do not be proud about coming back for more.'
        : 'That giant boar by the Stone has heard the sour note longer than any animal. Beat it and the Stone can be set right.')
      : !f.reported ? 'You have something to tell me, I think.'
      : !f.overlook ? 'The North Gate is open. Go through it, north of the Humming Stone, and tell me what you see from the overlook.'
      : !f.bridgeFixed ? 'One Stone mended, four to go. The desert is next. Odo can rebuild the Canyon Bridge if you bring him 6 pine resin, 6 marsh reeds and 25 coins.'
      : !f.desertDone ? 'The bridge is up. The Desert Stone is south-west, past the red rocks. Rest at the oasis fire on the way.'
      : !S.tools.flippers ? 'Two. The third is on the Drowned Coast, far to the east, across deep water. Go through the marsh into the Deep Swamp and ask Wren in Reedhaven how her people cross. Leave the mountains: the high road is still snowed in.'
      : !f.coastDone ? 'You have your flippers. Swim the channel east of Reedhaven to the Drowned Coast and find its Stone at the lighthouse. The mountains can wait until the snow clears.'
      : !f.mountDone ? 'Three, and the sea wind has melted the snow on the mountain road. Go through the North Gate and follow the ridge east to the Mountain Stone.'
      : !f.skyDone ? "Four. They say the Sleeper's Door has opened, in the far north-east of the mountains, and that a stair behind it climbs into the clouds. The last Stone must be up there."
      : !S.tools.dawn ? 'Hollow Pass is open again, south-east of camp. The Vault is behind the shrine at the far end. Find what the guardians left there, and we will take the Stones back.'
      : !f.won ? 'Through the Vault, behind the altar, past the black gate. Free the five Stones first, then him. And then come home.'
      : 'Nothing, today. If you cannot sit still, there are bounties on the board and places you have not found yet. Nobody here will think less of you for sitting still.';
  };

  // ---------- Questions you can ask ----------
  TOPICS.maren = () => {
    const f = F(), s = stage(), t = [{ q: 'What should I do now?', a: [marenHint()] }];
    if (s < 5) t.push({ q: 'Why are the animals wild?', a: [
      'About a month ago they changed. Boars that used to run from people started charging them. Their eyes glow purple, and when they are not fighting they all wander north.',
      'They are not evil. They are hearing something that hurts, and they cannot get away from it. I have seen people behave worse with less reason.'] });
    if (s < 5) t.push({ q: 'What is the Humming Stone?', a: [
      'A tall standing stone in the forest north of here. It hums one steady note. You stop hearing it after a day or two. Then it went sour, and I found out I had been sleeping well for eleven years.',
      'Bram knows the history. Ask him. Be gentle about it. He has got it into his head that it is his fault.'] });
    if (f.metMarl && s < 7) t.push({ q: 'About Marl', a: ['He is two years younger than me and has never once in his life come when he was called.', 'I would cut the bridge again. I want you to know that. I would do it, and I would stand there every morning after, the same as I did.'] });
    if (s === 7) t.push({ q: 'What happens now?', a: ['Repairs. Fences, mostly. Then a proper roof on the store before the rain, because there is going to be rain.', 'And you could unpack. I have noticed you do not unpack.'] });
    t.push({ q: 'What are bounties?', a: [
      'Jobs I pin to the board behind me. Three new ones every morning: thin out the wild animals, gather supplies, or track down that day\'s Elder.',
      'Finish one, collect your coins at the board, and spend them with Odo.'] });
    return t;
  };
  TOPICS.bram = () => {
    const f = F(), s = stage();
    const t = [
      { q: 'Who looked after the Stones?', a: [
        'The guardians made them. Ordinary people kept them. Stonekeepers sounds grand, but it only meant whoever lived nearest and was willing. My grandmother Edda was the last who did it properly.',
        'There are five: forest, desert, coast, mountain and sky. Their tablet still stands at the Still Pond, south-east of camp.'] },
      { q: 'What are the Stones for?', a: [
        'Each one keeps its own land coming back to itself. The tide returns, the snow melts, the seed remembers what it was. Bread rises. People forgive each other a little sooner. I cannot prove that last one.',
        'And the five together hold one long note that keeps the Sleeper asleep. When a Stone goes out of tune, the animals hear the Sleeper first. That is why they walk north.'] },
    ];
    if (s < 5) t.push({ q: 'What is the Sleeper?', a: [
      'The songs say it is as big as a hill, and that the mountains grew over it while it slept. I drew it that way as a boy, with teeth.',
      'My grandmother did not like the drawing. She said: it is only someone who has to sleep, Bram, and someone else who has to sing. I did not know what she meant. I was six.'] });
    if (s < 5) t.push({ q: 'Whose map was it?', a: [
      'My grandfather\'s. He surveyed this whole country on foot. Sixty years ago, the spring before I was born, he walked into Hollow Pass, and the map stops there.',
      'My mother would not have his name said in the house. I thought that if I could finish the line for him, then... I do not know. I had not got any further than finishing the line.'] });
    if (f.bossDead) t.push({ q: 'Why do you say it is your fault?', a: [
      'Every spring one of us rang the four pillars, one to four. That was the whole job. My mother made me promise.',
      'I went twice after she died. Then one spring it rained, and the next one I was busy. That was four years ago. I thought it was only a custom.'] });
    if (f.bossDead && s < 5) t.push({ q: 'Which Stone is next?', a: [
      ['The desert, once the bridge is rebuilt. Then the coast, then the mountains when the snow clears.', 'The coast. There is deep water in the way, so ask at Reedhaven in the Deep Swamp. The mountains come after, when the snow clears.', 'The mountains. The road is through the North Gate and east along the ridge.', 'The sky, if you can believe it. The way up is behind the Sleeper\'s Door, in the far north-east of the mountains.'][s - 1]] });
    if (s >= 5) t.push({ q: 'Tell me about your grandmother', a: [
      'She was small and she whistled. She took a lantern up to that Stone every spring until she was eighty-one, and then my mother carried it for her.',
      s === 7 ? 'I found the lantern hook by the back door this week. I had been hanging my hat on it.' : 'She never told me who she was singing to. I think she was waiting until I was old enough, and then I was old, and she was gone.'] });
    return t;
  };
  TOPICS.tamsin = () => {
    const f = F(), blocked = [];
    if (!S.tools.hook) blocked.push('Thorn walls. Too thick for a normal blade. The captain has a cutter she lends to people who have earned it.');
    else blocked.push('Thorn walls, but you have the cutter now. Swing at them. They are marked on your map.');
    if (!f.bossDead) blocked.push('The North Gate is sealed until the Humming Stone is mended. And the Canyon Bridge south is down, so nobody reaches the desert yet.');
    else if (!f.bridgeFixed) blocked.push('The Canyon Bridge south is down, so nobody reaches the desert yet. Talk to Odo about that.');
    else if (!f.coastDone) blocked.push('The mountain road is under snow. Nobody is getting up there until something changes the wind.');
    const t = [
      { q: 'Where should I explore?', a: [scoutHint()] },
      { q: 'Any tips for fighting?', a: [
        'Every animal warns you before it attacks. Boars shake. Moths puff up. Snappers blow bubbles.',
        'See the warning, dodge, then hit back while it recovers. Do not stand there trading blows.',
        'Low on hearts? Drink a tonic or come back to the fire. Animals you beat return when you rest.'] },
      { q: 'What is blocking the paths?', a: blocked },
      { q: 'What are Elders?', a: [
        'The oldest animal of each kind. They have heard the sour note the longest, so they are bigger and meaner.',
        'One turns up somewhere new each day, and I mark it on the bounty board. Beat it and it drops a crystal shard. Odo needs those for his best work.'] },
      { q: 'You came back for me', a: [
        'We got as far as the last bend. Then Bram sat down on the ground and said he was not going to leave another one in there.',
        'I did not know what he meant by another one. We went back. You were lighter than you look.'] },
    ];
    return t;
  };
  TOPICS.fenwick = () => {
    const f = F();
    const t = [
      { q: 'Why is the marsh dangerous?', a: f.bossDead ? [
        'It is better than it was. The snappers still come up to the boardwalks, but they look embarrassed about it.',
        f.snapjawDead ? 'And you saw to Old Snapjaw. I slept with the window open.' : 'Mind the old bell south-east of here, though. Something very large has moved in under it.'] : [
        'The snappers used to stay in the deep water. Since the hum went sour they come right up to the boardwalks.',
        'Go and listen to the old bell south-east of here. It is tuned to the Stone. While it rings flat, the marsh is not safe.'] },
      { q: 'Tell me about Moss Turtles', a: [
        'Gentle as cows and heavy as boulders. The sour note does not seem to bother them. Too slow to care, maybe.',
        'Hit one and it only hides in its shell. Blow a reed whistle and it walks over and sits down right where you stood.'] },
      { q: 'Who is the second chair for?', a: stage() === 7 ? ['It needs a new seat. She said so. She is quite right.'] : [
        'My daughter, Wren. She lives in Reedhaven, in the Deep Swamp east of here. There was fever, and she went, and I said it was too far.',
        S.found.reed ? 'You have seen her? Is she eating? What is she eating?' : 'If you are ever out that way, you could tell her the kettle still works.'] },
    ];
    return t;
  };

  // =================================================================================================================
  // 3. Lines spoken from inside functions. Key: the first page of the original.  Value: the new pages, or a function.
  // =================================================================================================================
  const SAY = {
    // ----- The prologue -----
    'Lead on. If the old map is right, the treasure is at the far end of this canyon.': [
      'My grandfather drew this map. The line stops at the far end of this canyon. He never came home to finish it.', 'Lead on. We will stay right behind you. If anything comes out of the grass, we are counting on you.'],
    'Slimes first, runes after. Clear the canyon behind us.': ['Not with those things still behind us. Clear the slimes out of the canyon first, then we will look.'],
    'Five standing stones in a half circle. Each is cut with a different sign: a leaf, a sun, a wave, a snowflake and a wing.': [
      'Five standing stones in a half circle. Each is cut with a different sign: a leaf, a sun, a wave, a snowflake and a wing.', 'There is no treasure. Only this. Someone has sat against the rune often enough to wear it smooth, and it is warm under your hand.'],
    'Hm. Treasure hunters.': ['The old man. Where did he get that map?', 'It does not matter. There is nothing here that anyone could want. Turn round and go home, and I will not have to do this.'],
    'Brave. Not clever, but brave.': ['You did not run. Nobody to run home to, I think. I know the look.'],
    'Easy. Do not get up too fast. You have been out for two days.': [
      'Easy. Do not get up too fast. You have been out for two days.', 'Bram, Tamsin and Mira ran. Then they stopped, and turned round, and went back in and carried you here. They have only told me about the running. I thought you should have the rest.',
      'I am Maren. This is Base Camp, the last village on the frontier. Sit by the fire. Odo has a story you should hear before you decide anything.'],

    // ----- Maren -----
    'You fixed it. I can hear it from here: one clean note.': [
      'I heard it. I was mending a strap and my hands stopped shaking. I had not noticed that they were.', 'And the North Gate opened by itself? Then Bram is right. The Stones are a kind of lock as well as a song.',
      'There are four more, and the animals are still heading north, so this is not over. Take my thorn cutter. It will get you through the thorn walls you have walked past.', 'I was keeping it for somebody who came back.'],
    'Good, you made it. I am Maren, captain of this camp. Rest at the fire whenever you like: it heals you and saves your progress.': [
      'You are on your feet. Good. Rest at the fire whenever you like: it heals you and saves your progress.', 'Here is the trouble. The animals have turned wild. Their eyes glow purple and they attack on sight. There are nine of us left here, and I mean to keep it at nine.',
      'It started when the Humming Stone in the forest began to sound wrong. Somebody has to go and mend it. You stood in front of that thing in the pass and did not run, so I am asking you.',
      'First take the north trail to the Old Watchtower. The keepers left a lantern there, and you will need it. Ask me anything before you go.'],

    // ----- Odo, Mira, Bram, Tamsin -----
    'I am Odo. I make things. Bring me healing herbs and I will brew tonics that restore your hearts.': [
      'Odo. I make things. Lately I mostly mend them. Bring me healing herbs and I will brew tonics that restore your hearts.', 'Bring me pine resin, reeds, coins from bounties and crystal shards, and I will improve your blade, boots, coat and lantern. I like work that lasts.'],
    'Welcome to the trading post. I buy herbs, resin and reeds, and I sell tonics and supplies.': [
      'You are up. I was the one who shouted run. I was also the one who ran first. I would sooner you heard it from me.', 'So. I buy herbs, resin and reeds, and I sell tonics and supplies. I get one crystal shard a day, and now and then something special. Have a look.'],
    'I am Bram. I draw the maps. My family looked after the Humming Stone for six generations, before people forgot what it was for.': [
      'Bram. I draw the maps. My family looked after the Humming Stone for six generations, and I am the one who stopped.', 'I took you into that canyon for an old map and a feeling. I am sorry. Ask me whatever you like.'],
    'Back for more old stories?': () => [turn('bram', {
      0: ['Sit down. Mind the ink.', 'I have been trying to draw that shrine from memory. I keep getting the distances wrong. I was running.'],
      1: ['I heard it from here. I had forgotten what it sounded like. I had to put the pen down.', 'One mended. You have done what my family could not. What my family did not.'],
      3: ['Three. I have started a clean sheet, with all five marked. I have not dared to do that since I was a boy.', 'Is it true, about the crews on the flats? Lying down at last? Good. That is good.'],
      5: ['I have his map here. I keep looking at where the line stops.', 'Go carefully. If he asks who I am, you can tell him. Lise\'s boy.'],
      7: ['I finished the line. Hollow Pass, the shrine, and on up to the door. It is a very short line, for sixty years.', 'Pip coloured the sea in. It is orange. I am leaving it.'],
    })],
    'Tamsin, camp scout. I know what is out there and what bites.': [
      'Tamsin. Camp scout. I know what is out there and what bites.', 'I ran, in the pass. We came back for you, but I ran first. You should know that before you take my advice.'],
    'Where to next?': () => [turn('tamsin', {
      0: ['Where to next?', 'I walked the fence twice this morning. Nothing got in. What do you need?'],
      1: ['The tracks still all go north, but they are wandering now. They stop to eat. Where to next?', 'My father left the gate open last night. On purpose. Things are changing. Where to next?'],
      3: ['Birds this morning. Real ones, making a racket. Where to next?', 'I can see further than I could a month ago. I do not know if that is the air or me. What do you need?'],
      5: ['Every track in the country goes north today. They are not stopping to eat. What do you need?', 'Say what you need and I will tell you what I know. Then go and get him.'],
      7: ['No trouble anywhere. I went out looking for some and came back with mushrooms. Where to next?', 'Dad is learning to read my maps. He holds them upside down and will not be told. Where to next?'],
    })],

    // ----- Villagers -----
    'You beat Old Snapjaw? Then I owe you a fish. The whole marsh owes you one.': () => [stage() >= 5 ? now(VL.v4)[1] : 'I put a line in by the bell this morning and nothing took it. I mean nothing took the line. It was wonderful.'],
    'Two Stones fixed, they say. The boars near my fence have been calmer all week. Thank you.': (who) => { const k = Object.keys(VL).find((q) => VILLAGERS[q].name === who); return [now(VL[k || 'v1'])[0]]; },

    // ----- Marl, Wren, Fenwick, Garrick -----
    'Dig wherever you see a sandy X. And there is a big hollow mound out in the Far Dunes, east through the gap in the cliffs. I never dared open it.': () => [turn('marl', MARL)],
    'You cleared the Scorpion Pit? Then you have earned this. It has dug up half this desert.': ['You cleared the Scorpion Pit. Then this is yours. It has dug up half this desert, and it never complained.', 'When you get back to camp, you can tell my sister I am thin, and otherwise well.'],
    'Marl. I dig for a living. This desert is full of buried things, each marked with a sandy X.': () => (F().st_marlMet ? [
      'My claim is the Scorpion Pit, south-east of here. Clear the scorpions out and open the chest, and my spare shovel is yours.'] : (F().st_marlMet = 1, [
      'You came over the bridge? Then she has had it put back up.', 'Marl. Captain Maren is my sister. I was on this side when she cut it. It was the right thing to do. I would have liked a wave.',
      'I dig for a living. This desert is full of buried things, each marked with a sandy X.', 'My claim is the Scorpion Pit, south-east of here, and the scorpions took it. Clear them out and open the chest, and my spare shovel is yours.'])),
    'Three reeds? I will boil you a tonic for those. There.': ['Three reeds? I will boil you a tonic for those. There. Drink it hot if you can stand to.'],
    'They are ready. Toad hide, sealed with slime wax and cured overnight. Nothing swims like a toad.': [
      'They are ready. Toad hide, sealed with slime wax and cured overnight. Nothing swims like a toad.', 'They work in calm water. The open sea and a rising tide are too strong for anyone, so do not try. I have sewn up enough people who tried.'],
    'You want to cross the east channel to the coast? Nobody wades that. We swim it, in flippers made of giant toad hide.': [
      'You want to cross the east channel to the coast? Nobody wades that. We swim it, in flippers made of giant toad hide.', 'I can make you a pair, but I need three things. Four good toad hides: the Bog Toads all over this swamp drop them.',
      'Slime wax to seal the seams. Only the Slime Mother makes enough, down in the Slime Den to the east. And then a night for them to cure.', 'Bring me the hides and the wax and we will start. I will be here. I am always here. There is fever in three houses.'],
    'Careful near the water, friend. See bubbles? That is a Marsh Snapper waiting for you.': [
      'Careful near the water, friend. See bubbles? That is a Marsh Snapper waiting for you.', 'I am Fenwick. I cut reeds and carve whistles. Bring me 3 marsh reeds and I will carve you one. Moss Turtles will follow it anywhere.'],
    'Oh, you have three already. One moment... there. Blow it where you want a Moss Turtle to sit.': ['Oh, you have three already. One moment... there. The mouthpiece is a little crooked. Blow it where you want a Moss Turtle to sit.'],
    'Three good reeds. One moment... there. Blow it where you want a Moss Turtle to sit.': ['Three good reeds. One moment... there. The mouthpiece is a little crooked. Blow it where you want a Moss Turtle to sit.'],
    'You raised the Sunken Road! My grandmother always said a turtle could do it.': () => [turn('fenwick', {
      0: ['You raised the Sunken Road! My grandmother always said a turtle could do it.', 'Come in, come in. Not that chair. Well, all right, that chair.'],
      3: ['The herons are back. They stand about as if they had never left.', 'I have carved eleven whistles this week. There are only two of us to blow them.'],
      5: ['The water has gone still. I do not mean calm. Nothing is under it.', 'I keep thinking of Wren out there with those sick people. Go on. Do not let me keep you.'],
      7: ['Listen to that. Frogs. I used to complain about the frogs.', 'She is coming again at the end of the month. I have bought a second spoon.'],
    })],
    'That edge will hold. Bog iron never rusts. It only gets meaner.': () => [F().st_odo_bog ? 'That edge will hold. So the tinker at your camp was mine? Hm. He was the best I had. I told everyone about the boat because I did not want to tell them that.' : 'That edge will hold. Bog iron never rusts. If your tinker ever asks who folded it, tell him.'],
    'Let me see that sword. Hm. Camp steel. Soft as cheese. It will do for boars.': [
      'Let me see that sword. Hm. Camp steel. It will do for boars. Somebody has looked after it, though. Somebody who was taught.', 'Iron grows in this swamp, did you know? It settles out of the black water, a grain a year. We call it bog iron, and a blade edged with it does not dull.',
      'The biggest lump I ever saw sits on a rock in the deep water north-east of here. Old Ironjaw sleeps on it. He took a boat out from under my last apprentice. The boy swam ashore and kept walking, and I never had another.',
      'You would need to swim out. Bring me that lump and 4 marsh reeds for the binding, and I will forge it onto your blade. No charge. I want that snapper gone.'],
    'You put the Captain down? Truly down?': ['You put the Captain down? Truly down?', 'He was my grandfather. When I was small I used to watch him walk past at low tide, and wave.', 'Take this. It is what the village saved to hire someone braver than us.'],

    // ----- The Stones -----
    'The Stone hums a flat, sour note. This is what is driving the animals wild.': (who, p) => ['The Stone hums a flat, sour note. You feel it in your teeth. This is what is driving the animals wild.', p[1]],
    'You hold the shard to the Stone. It rings one clean note, the Stone picks it up, and the sour hum is gone.': null,
    'The Rootwood sags and goes still. Far above you, the Humming Stone rings one clean note, and the sour hum is gone.': [
      'The Rootwood lets go. It has been holding on to that note with everything it had, and now it sags, and is only a tree. Far above you, the Humming Stone rings clean.',
      'The purple glow drains out of the roots. It is so ordinary a sound that it takes you a moment to know why your eyes are stinging.', 'Far to the north, stone grinds on stone. The North Gate is opening.'],
    'The last plate stops rattling. Above you the Desert Stone rings one clean note.': [
      'The last plate stops rattling. It has been digging for longer than there has been anyone to tell it to stop. Above you the Desert Stone rings one clean note.',
      'Two Stones are mended. Across the desert the dust piles stop moving and the Tumble Thorns slow down.', 'Far to the east, past the Deep Swamp, you hear the sea answer. The next Stone is on the Drowned Coast, across deep water.'],
    'The great arms slide back into the dark water. Above you the Coast Stone rings one clean note, and the lighthouse lamp steadies.': [
      'The water moves. It is the tide, going out, and the great arms go with it, unhurried, toward the deep. Above you the Coast Stone rings one clean note, and the lighthouse lamp steadies.',
      'Along the flats, the drowned crews stop where they are. One by one, like men at the end of a long shift, they lie down.', 'A cold, clean wind comes off the sea and heads inland, toward the mountains. The snow on the high road will not last.'],
    'The Yeti sits down in the snow, puzzled, as if it has just woken up. Above you the Mountain Stone rings one clean note.': [
      'The Yeti sits down in the snow and puts his hands over his ears, and finds that he does not need to. Above you the Mountain Stone rings one clean note. He is asleep before it fades.',
      "North of here, stone grinds on stone. The Sleeper's Door is opening.", 'Whatever slept behind it is not there now. But the wind coming out of that doorway smells of rain, and it is blowing from above.'],
    'The Storm Hawk folds its wings and drops away through the clouds. The Sky Stone rings, and four notes answer from far below: forest, desert, coast and mountain.': [
      'The Storm Hawk folds its wings and drops away through the clouds. The Sky Stone rings, and four notes answer from far below: forest, desert, coast and mountain.',
      'Five Stones, one steady hum. Somewhere a long way south, water is running over a ford. You did this. For a moment the whole sky is still.'],
    'Through the spyglass you see the northern mountains. On the highest peak a purple light pulses slowly, like something breathing.': [
      'Through the spyglass you see the northern mountains. On the highest peak a purple light pulses slowly, like something breathing.', 'Far below, lines of animals are walking toward it. Boars, moths, a white hare. None of them looks at any other.',
      'Mending the forest Stone slowed them, but the other Stones are still out of tune. The mountain road is snowed in for now, and there is plenty left to do behind you.'],

    // ----- The voice -----
    'One. I can feel it again.': ['One. I can hear the forest. I had forgotten the sound of her.', 'Four more, little one. Someone else is listening too. Be quick.'],
    'Two. The sea is next, and deep water lies in the way.': ['Two. The sea is next, and deep water lies in the way.', 'The marsh folk of Reedhaven know how to cross it. Be gentle with the people on the coast. They lost more than the rest.'],
    'Three. The mountain road is open now. Go north through the gate beyond the forest.': ['Three. I was afraid to hear that one again. Thank you.', 'The mountain road is open now. Go north through the gate beyond the forest.'],
    'Four. Only mine is left.': ['Four. Only mine is left.', "It is above you. Go through the Sleeper's Door and climb.", 'There is something I ought to have told you by now. Climb first. I will find a way to say it.'],
    'I hear my sister of the forest. Go on.': ['One. The colour is coming back into it. Go on.'],
    'The sun serpent stirs. Go on.': ['Two. They are calling to each other. Go on.'],
    'The old turtle is awake. Go on.': ['Three. He can hear you now. Go on.'],
    'The white one remembers her name. One more.': ['Four. He is frightened, I think. So was I, the first time. One more.'],
    'That is the one. We made it to undo ourselves, if we ever had to.': ['That is the one. We made it to undo ourselves, if we ever had to.', 'The gate behind the altar leads to him. He has cut a piece out of every land and set its Stone in the middle, where nothing can change it. Take them back.'],

    // ----- The theft -----
    'Five. All five, set ringing by one pair of hands.': [
      'Five. A sour Stone cannot be lifted. I have tried. They had to be mended first, and there was nobody left who would do that for me.', 'You did it well. You were careful with them. I watched you.', 'I am sorry about this part. Step away from the Stone.'],
    'You have grown. That one I felt.': ['That one I felt. You have come a long way from the canyon.', 'It changes nothing. When I am finished, nobody will ever lose anything again. Not even you.'],
    'Breathe. I have you. I had just enough left to carry you, as I did once before.': [
      'Breathe. I have you. I had just enough left to catch you.',
      'You know this place. This is where you stood in front of him when you could have run, and it is where I chose you.',
      'I am the last of the five guardians. The sky was mine. His name is Vane. He was a mapmaker. The sea drowned his son, on an ordinary tide, and he set out to hold the world still so that it could never happen again.',
      'He lifted one Stone, for one night, and forty ships went down. So we sang him to sleep behind the great door. It took everything we were. The others went silent. I became a whisper.',
      'A month ago he woke. He could not lift the Stones while they were sour. I knew that. But left sour, they would have killed every creature that could hear them.',
      'So I let you mend them, and I did not warn you. That is mine to carry, not yours.',
      'Behind this shrine is our Vault, and in it the blade we forged to undo our own seals. Five halls, five tests. You carry every tool you need.',
      'And the old man at your camp, with the map. Ask him who drew it. He should hear this from you, and not from me.',
      'Take the blade. Open his gate. Bring them home.'],

    // ----- The end -----
    'He is not here. Five lights hang over the seat, and ': null,
    'You took them back. All five. Do you know how long I waited behind that door, listening to them hum?': [
      'You took them back. I listened to each one go.', 'I walked every mile of this country and drew it, and every year I had to cross something out. A village. A wood. A boy. In here, nothing is ever crossed out.',
      'I drew Ardley once. I could put it here for you. The river running, and every door open, for good. You would never have to shut them.', 'No? No. You already have, haven\'t you. I never could.', 'Come, then. Third time.'],
    'The dark fire goes out of him all at once. What is left is a tired man in an old explorer\'s coat. He looks at his hands, then at you.': [
      'The dark goes out of him all at once. What is left is a man in an old surveyor\'s coat, younger than Bram, looking at his hands.',
      '"It was so quiet behind that door," he says. "I thought quiet was what I wanted." Then, after a while: "Is the tide in, or out?"',
      'You tell him you do not know. He nods slowly. "No," he says. "You would have to go and look."',
      'He takes a folded map out of his coat and holds it out until you take it. "The old man," he says. "With my wife\'s chin. Give him that."',
      'Five notes ring together. Roots, sunlight, salt water, snow and wind pour past you as the guardians come home. The Hollow comes apart, and each stolen piece of land goes back to where it was cut from. He lets it go. He goes with it.',
      'You wake by the fire at Base Camp with the map in your hand. High over the mountains something vast and slow turns once in the clouds, sings a single note, and is gone.'],

    // ----- Vault -----
    'A stone table with five hollows cut into it. ': null,
    'The fifth fragment drops into place. The five pieces run together like water and stand up out of the stone as a blade the colour of sunrise.': [
      'The fifth fragment drops into place. The five pieces run together like water and stand up out of the stone as a blade the colour of sunrise.', 'It weighs almost nothing. It was made by five who hoped very much that nobody would ever need it.'],
  };
  Object.keys(SAY).forEach((k) => { if (SAY[k] === null) delete SAY[k]; }); // left as they are: the numbers in them matter more than the wording

  // Single pages: signs, locks, doors, and anything the table above does not replace as a whole
  const LINE = {
    'North: the Pinewood, the Old Watchtower and the Humming Stone.': 'North: the Pinewood, the Old Watchtower and the Humming Stone.',
    'West: the Stone Yard. South: the Canyon Bridge (closed).': () => 'West: the Stone Yard. South: the Canyon Bridge' + (F().bridgeFixed ? '. The word CLOSED has been painted out.' : ' (closed). Someone has started to paint out the word DESERT, and stopped.'),
    'Right now it rings flat and sour. The reeds all lean toward the north.': () => (F().stolen && !F().won ? 'It is not ringing at all.' : F().bossDead ? 'It rings by itself, sweet and slow. The reeds have straightened up.' : 'Right now it rings flat and sour. The reeds all lean toward the north.'),
    'You put your ear to it. Far inside, something enormous is breathing, slowly, like someone keeping watch.': () => (F().mountDone ? 'It stands open. Past it a stair goes up into the light, and the wind on it smells of rain.' : 'You put your ear to it. Far inside, something enormous is breathing, slowly, like someone keeping watch.'),
    'THE MOON ROAD. It only holds a traveller at night. Be off it before dawn.': 'THE MOON ROAD. It only holds a traveller at night. Be off it before dawn. The keepers walked it when they missed home.',
    'Something is buried here, too deep to scrape out by hand. Marl the prospector at the Palm Oasis has a shovel.': 'Something is buried here, too deep to scrape out by hand. Marl the prospector at the Palm Oasis has a shovel.',
    'The animals guarding this chest will not let you near it. Defeat all of them first.': 'Whatever is guarding this chest will not let you near it. Defeat all of them first.',
    'Fresh rockfall blocks Hollow Pass. Your friends must have carried you out just before it came down.': 'Fresh rockfall blocks Hollow Pass. There are three sets of footprints coming out, close together, all deep. They were carrying someone.',
    "The Sleeper's Door is shut. Whatever the White Alpha guards, it guards this too.": "The Sleeper's Door is shut. It is tied to the Mountain Stone, and will not open until that Stone rings true.",
    'A gate of black glass. It does not open to hands.': 'A gate of black glass. It does not open to hands. Your reflection in it stands a little too still.',
    // the old keepers and the surveyor, on the walls of the five dungeons
    'The big chest holds the Boss Key.': 'The big chest holds the Boss Key. Below this, neatly, a surveyor\'s mark and the letter V.',
    'The sluice wheel is past the first locked door. High sand opens the way north. Low sand opens the way east.': 'The sluice wheel is past the first locked door. High sand opens the way north. Low sand opens the way east. V. counted these halls twice and got two answers.',
    'Three marks are cut by every valve: floor, middle and top. Each doorway in here is cut for one of them.': 'Three marks are cut by every valve: floor, middle and top. Each doorway in here is cut for one of them. Beside the middle mark, at the height of a child: RAFE.',
    'Cold: the ice bridges hold and the ice walls stand. Hot: both are gone.': 'Cold: the ice bridges hold and the ice walls stand. Hot: both are gone. Below, in the same small hand: C. carried everything today and did not complain.',
    'One ring: the bridge north of the first hall. Two rings: the bridge east of the map room. The bell is behind the first lock.': 'One ring: the bridge north of the first hall. Two rings: the bridge east of the map room. The bell is behind the first lock. And below: C. to wait at the fire. Not an hour.',
    // the Vault
    'THE DARK HALL. What you seek is written on the floor, and only light will show it.': 'THE DARK HALL. What you seek is written on the floor, and only light will show it. Bring your own. Nobody will bring it for you.',
    'THE BURIED HALL. Five marks. Four are empty graves, and the dead in them do not like company. The true one lies in the middle of the others.': 'THE BURIED HALL. Five marks. Four are empty graves, and what is in them does not like company. The true one lies in the middle of the others.',
    'Five passages lead off this room. Over each is a sign: a lantern, a spade, a bow, a wave and a sword.': 'Five passages lead off this room. Over each is a sign: a lantern, a spade, a bow, a wave and a sword.',
    // the ground opening beside each Stone
    'The seal breaks, but the Stone does not clear. Its sour note is not coming from the Stone at all. It is coming from underneath.': 'The seal breaks, but the Stone does not clear. The sour note is not coming from the Stone at all. It is coming from underneath, and the Stone has been trying to sing over it.',
    'The beast is down, but the Stone does not clear. Its sour note is not coming from the Stone at all. It is coming from underneath.': 'It lies still, and the purple goes out of its eyes. But the Stone does not clear. The sour note is coming from underneath, and the Stone has been trying to sing over it.',
    'Whatever is souring this Stone is at the bottom of that.': 'Whatever is souring this Stone is at the bottom of that.',
    'The Stone hums one clean, steady note now. This one is fixed.': 'The Stone hums one clean, steady note. A bird has started a nest on top of it.',
    'The Desert Stone hums one clean, steady note. Two Stones are fixed now.': 'The Desert Stone hums one clean, steady note. The sand around it has settled into rings.',
    'The Mountain Stone hums one clean, steady note. Four Stones are in tune now.': 'The Mountain Stone hums one clean, steady note. There is a green shoot in the snow beside it.',
    'The Stone hums one clean, steady note.': 'The Stone hums one clean, steady note. You find you are breathing in time with it.',
    'The Stone is dark and silent. Its heart is gone.': 'The Stone is dark and silent. You put your hand on it anyway.',
    'Five hollows, all filled. The blade is yours. The black gate behind the altar will open to it.': 'Five hollows, all filled. The blade is yours. The black gate behind the altar will open to it.',
    'Free the Stones. Each one sits in a stolen piece of its own land.': 'Free the Stones. Each one sits in a stolen piece of its own land, like a pressed flower.',
    'Locked. You need a small key.': 'Locked. You need a small key.',
  };
  Object.keys(LINE).forEach((k) => { if (LINE[k] === k) delete LINE[k]; });
  // Pages with a changing part in them
  const RX = [
    [/^The sign of the (\w+)\. (.*)$/, (m, sign, st) => { const cold = st.indexOf('cold') >= 0, burn = st.indexOf('burns') >= 0;
      return 'The sign of the ' + sign + '. ' + (F().won ? 'It is warm, and it hums a little when you touch it.' : burn ? 'It burns with a steady light, though its Stone is gone.' : cold ? 'It is cold.' : 'It glows.'); }],
  ];

  // Titles and subtitles that sweep across the screen. Key: the original title, or title|subtitle where the title is shared.
  const BANNER = {
    'Hollow Pass|Three days south of the last village': ['Hollow Pass', 'Where the old map stops'],
    'Base Camp|The last safe place on the frontier': ['Base Camp', 'The last village on the frontier'],
    'The Elder Rootwood': ['The Elder Rootwood', 'It took hold of the note and would not let go'],
    'The Iron Centipede': ['The Iron Centipede', 'Built to dig, and never told to stop'],
    'The Abyssal Kraken': ['The Abyssal Kraken', 'It came in on the tide that did not turn'],
    'The Yeti': ['The Yeti', 'He only came in to listen'],
    'The Storm Hawk': ['The Storm Hawk', 'It nests where the whale used to sleep'],
    'Chapter one complete|The mountain road opens later': ['Chapter one complete', 'The mountain road opens later'],
    "New area unlocked|The Guardians' Vault": ["The Guardians' Vault", 'The way is open, behind the shrine'],
    'The Hollow|Everything here was stolen': ['The Hollow', 'Everything here is exactly as it was'],
    'Hollow Pass|Where it began': ['Hollow Pass', 'Where you did not run'],
    'All 5 Stones recovered|The way to the throne is open': ['All 5 Stones recovered', 'The way to the throne is open'],
    'The Humming Stone rings out|Something big heard it': ['The Humming Stone rings out', 'Something that loved it heard'],
  };
  const TOAST = {
    'He is right there. Hit him!': 'He is reaching for the Stones. Hit him!',
    'You fall, and the wind throws you back onto the stone.': 'You fall, and the wind sets you back on the stone.',
    'The clam gives up a pearl.': 'The clam gives up a pearl.',
    'Take the bog iron to Garrick the smith in Reedhaven.': 'Take the bog iron to Garrick the smith in Reedhaven.',
    'A Hollow Shade. He made these. They hit hard, so dodge the swing.': 'A Hollow Shade. Someone tried to make people, and this is what came. They hit hard, so dodge the swing.',
  };
  Object.keys(TOAST).forEach((k) => { if (TOAST[k] === k) delete TOAST[k]; });
  const FLOAT = {
    'Mira: Quiet in here, isn’t it?': 'Mira: No birds. Did you notice?', 'Tamsin: I heard something squelch.': 'Tamsin: Something moved in that grass.',
    'Bram: My grandfather walked this pass. He never said what he found.': 'Bram: He would have camped about here.', 'Mira: Is that ALL the slimes?': 'Mira: Is that all of them?',
    'Tamsin: The walls are getting closer.': 'Tamsin: It gets narrow. I do not like narrow.', 'Bram: Nearly there. I can smell gold.': 'Bram: Sixty years. Nearly there.',
    'Tamsin: ...that is not a treasure room.': 'Tamsin: Bram. That is not a mine.', 'Wrong grave!': 'Something was waiting in it!',
  };
  const CARDS = {
    'They said there was treasure at the end of Hollow Pass.': [
      'Two summers ago the river at Ardley stopped, and the village emptied. You were the last to leave. You went round and shut the doors.', 'Since then you have walked in front of other people for money.',
      'This job is three explorers, an old map, and a canyon called Hollow Pass.', 'They said there was treasure at the end of it.'],
    'Then nothing.': ['Then nothing.', 'Cold stone under your cheek. Footsteps, going away.', 'And a voice, from very far off.', '“Yes. He’s the one.”', 'Then footsteps again. Coming back.', 'You dream of being carried. Of rain on your face. Of a fire.'],
    'The last thing you see is all five Stones, turning slowly above his open hand.': ['The last thing you see is all five Stones, turning slowly above his open hand.', 'You mended every one of them.', 'Then the sky lets go of you.', 'You fall for a long time.', 'Something catches you.'],
  };
  // The line at the top of the screen
  const GOAL = {
    'Draw your sword': 'Your friends have run. Draw your sword',
    'Tell Captain Maren the forest Stone is fixed': 'Tell Captain Maren the forest Stone is mended',
    'He is here': 'He has come for the Stones. Hit him',
    'Climb to the throne in the Hollow and face Vane': 'The Stones are free. Climb to the throne in the Hollow and face Vane',
    'Everything on the frontier is done for now. New bounties are posted every day': 'Everything on the frontier is done for now. Sit by the fire. New bounties are posted every day',
  };
  // Words on the menu and shop panels
  const PANEL = [
    ['Captain Maren posts three jobs every morning. Come back tomorrow for new ones. Today\'s Elder is marked on your map.', 'Captain Maren pins up three jobs every morning, in small square writing. Come back tomorrow for new ones. Today\'s Elder is marked on your map.'],
    ['The Stones are home and the Sleeper is gone.', 'The Stones are home. The tide goes out and comes back.'],
    ['Vane holds all five Stones. Take them back.', 'Vane holds all five Stones, and nothing on the frontier is moving. Take them back.'],
    ['Five Stones went sour. Set them right one at a time, in this order. Each one opens the road to the next.', 'Five Stones went sour. Mend them one at a time, in this order. Each one opens the road to the next.'],
    ['You have not seen this one yet.', 'You have not seen this one yet.'],
    ['Nothing. You have done everything on the frontier for now.', 'Nothing. You have done everything on the frontier for now. You could unpack.'],
  ].filter(([a, b]) => a !== b);

  // ---------- The wrappers ----------
  const page = (t) => { if (typeof t !== 'string') return t; const v = LINE[t]; if (v !== undefined) return typeof v === 'function' ? v() : v; for (const [re, fn] of RX) if (re.test(t)) return t.replace(re, fn); return t; };
  const say0 = say;
  say = function (who, pages, done, topics) {
    const v = SAY[pages[0]];
    return say0(who, (v ? (typeof v === 'function' ? v(who, pages) : v) : pages).map(page), done, topics);
  };
  const banner0 = banner;
  banner = function (title, sub, ms) { const v = BANNER[title + '|' + sub] || BANNER[title]; return v ? banner0(v[0], v[1], ms) : banner0(title, sub, ms); };
  const toast0 = toast; toast = function (html, ms) { return toast0(TOAST[html] || html, ms); };
  const float0 = floatText; floatText = function (str, x, y, color) { return float0(FLOAT[str] || str, x, y, color); };
  const cards0 = storyCards; storyCards = function (lines, done) { return cards0(CARDS[lines[0]] || lines, done); };
  const panel0 = openPanel; openPanel = function (kind, html, locked) { for (const [a, b] of PANEL) if (html.indexOf(a) >= 0) html = html.replace(a, b); return panel0(kind, html, locked); };
  const goal0 = objective;
  objective = function () {
    if (F().won && !F().st_bram_won) return { text: 'Bring the old map to Bram, by the campfire', x: 38.3 * TILE, y: 52.4 * TILE };
    const o = goal0(); if (o && GOAL[o.text]) o.text = GOAL[o.text];
    return o;
  };

  { const t = document.getElementById('titleTag'); if (t) t.textContent = 'Five Humming Stones kept this land alive. Now they have gone quiet. Find out why.'; }

  STORY.keys = [].concat(Object.keys(SAY), Object.keys(LINE).filter((k) => !Object.values(LORE).some((l) => l.text.includes(k))), Object.keys(TOAST), Object.keys(FLOAT), Object.keys(CARDS), Object.keys(GOAL), PANEL.map((p) => p[0]), Object.keys(BANNER).map((k) => k.split('|')[0]));
  const count = (o) => Object.values(o).reduce((n, v) => n + (Array.isArray(v) ? v.length : typeof v === 'object' ? count(v) : 1), 0);
  STORY.counts = () => ({ legend: 4, loreNotes: 11, places: Object.keys(place).length, lands: Object.keys(land).length, tools: Object.keys(tool).length + 1, beastNotes: Object.keys(beast).length,
    villagerLines: count(VL), villagerQuests: 8, ambientLines: count(AMB.odessa[1]) + count(AMB.finn[1]) + count(AMB.cirrus[1]) + count(REEDHAVEN) + count(MARL),
    scenes: Object.values(SCENES).reduce((n, q) => n + q[1].length, 0), scenePages: Object.values(SCENES).reduce((n, q) => n + q[1].reduce((m, s) => m + (Array.isArray(s[2]) ? s[2].length : 5), 0), 0),
    inlineScripts: Object.keys(SAY).length, singleLines: Object.keys(LINE).length, banners: Object.keys(BANNER).length, toasts: Object.keys(TOAST).length, chatter: Object.keys(FLOAT).length,
    storyCards: count(CARDS), objectives: Object.keys(GOAL).length + 1, panels: PANEL.length });
  STORY.say = SAY; STORY.line = LINE; STORY.cards = CARDS;

  // Wren's four stock lines go through the same door
  ['Welcome to Reedhaven. Few come this deep. Rest at our fire; you can travel between fires you have rested at.', 'Mind the Bog Toads. Watch for the ring on the ground and step out of it before they land.',
    'South-east of here the ground drips into a hole we call the Slime Den. Whatever you cut down there comes back as two.', 'Bring me 3 marsh reeds and I will boil you a tonic, any time your pouch has room.'].forEach((k) => { SAY[k] = () => [turn('wren', REEDHAVEN)]; STORY.keys.push(k); });
}
