const Discord = require("discord.js");

// Daily reward. One claim per UTC calendar day. Consecutive days build a streak up to 7.
// Valtz rises each streak day; day 7 pays more Valtz, 1 Golden Valtz and a random Legendary bey
// (the bot has no "epic" tier, so Legendary is used for the epic reward).
const BASE_VALTZ = 100;   // day 1
const STEP_VALTZ = 50;    // added per extra streak day (day 6 = 350)
const DAY7_VALTZ = 500;   // day 7 payout instead of the normal step
const DAY7_GV = 1;
const MAX_STREAK = 7;

const todayUTC = () => new Date().toISOString().slice(0, 10);
const yesterdayUTC = () => new Date(Date.now() - 86400000).toISOString().slice(0, 10);

module.exports.run = async (client, message, args, prefix, player, db) => {
  const users = db.collection("users");
  const stats = await users.findOne({_id: message.author.id});
  if(!stats) return message.reply(`you haven't started the game yet. Type \`\`${prefix}start\`\` to begin.`);

  const today = todayUTC();
  if(stats.dailyLast === today){
    const next = new Date();
    next.setUTCHours(24, 0, 0, 0);
    const left = next - Date.now();
    const h = Math.floor(left / 3600000), m = Math.floor((left % 3600000) / 60000);
    return message.reply(`you already claimed today's daily. Come back in **${h}h ${m}m** (at 00:00 UTC).`);
  }

  // Streak continues only if the last claim was yesterday; day 7 is followed by a fresh day 1.
  const prevStreak = stats.dailyStreak || 0;
  const continuing = stats.dailyLast === yesterdayUTC() && prevStreak >= 1;
  const streak = continuing && prevStreak < MAX_STREAK ? prevStreak + 1 : 1;
  const isDay7 = streak === MAX_STREAK;
  const valtz = isDay7 ? DAY7_VALTZ : BASE_VALTZ + (streak - 1) * STEP_VALTZ;
  const gv = isDay7 ? DAY7_GV : 0;

  // Claim atomically: the filter fails if another claim for today already landed.
  const res = await users.updateOne(
    {_id: message.author.id, $or: [{dailyLast: {$exists: false}}, {dailyLast: {$ne: today}}]},
    {$set: {dailyLast: today, dailyStreak: streak}, $inc: {coins: valtz, gv: gv}}
  );
  if(!res.matchedCount) return message.reply("your daily was already claimed. Try again later.");

  const fields = [];
  if(isDay7){
    const names = [...client.legendarybeys.keys()];
    const name = names[Math.floor(Math.random() * names.length)];
    const cons = client.legendarybeys.get(name);
    const bey = new cons(message.author.id);
    bey.level = 1;
    bey.xp = 0;
    bey.gen = 1;
    await users.updateOne({_id: message.author.id}, {$push: {beys: bey}});
    fields.push({name: "Day 7 bonus", value: `1 Golden Valtz and a random Legendary bey: **${bey.name}**.`});
  }

  const embed = new Discord.MessageEmbed()
    .setTitle(`Daily reward: day ${streak} of ${MAX_STREAK}`)
    .setDescription(`You received **${valtz} Valtz**.${isDay7 ? "" : ` Come back tomorrow to keep the streak going.`}`)
    .addFields(fields)
    .setColor("#50c878");
  message.channel.createMessage({embed: embed});
};

module.exports.help = {
  name: "daily",
  aliases: ["dailyreward"]
};
