'use strict';
// A playful, locally randomized reading. No data is collected or sent anywhere.
const deck = [
  {name:'The Star',roman:'XVII',symbol:'✧',keywords:'Harapan · cahaya · pemulihan',messages:{hidup:'Ada secercah harapan yang sedang tumbuh. Hal kecil yang kamu rawat hari ini bisa menjadi cahaya di hari berikutnya.',cinta:'Kelembutan bisa membuka pintu yang lama tertutup. Mulailah dengan jujur pada perasaanmu sendiri.',mimpi:'Mimpimu boleh terdengar jauh, tapi satu langkah kecil tetap membawa kamu lebih dekat.'},note:'Pesan kecil: jangan meremehkan kemajuan yang pelan.'},
  {name:'The Moon',roman:'XVIII',symbol:'☾',keywords:'Intuisi · mimpi · misteri',messages:{hidup:'Tidak semua jalan harus terlihat jelas sekarang. Izinkan dirimu menjelajah tanpa buru-buru menemukan semua jawabannya.',cinta:'Ada perasaan yang ingin didengar. Beri ruang untuk bertanya, bukan hanya menebak-nebak.',mimpi:'Sebuah ide yang tampak aneh mungkin menyimpan percikan menarik. Catat dulu, putuskan nanti.'},note:'Pesan kecil: istirahat juga bagian dari perjalanan.'},
  {name:'The Sun',roman:'XIX',symbol:'☼',keywords:'Keceriaan · kehangatan · terang',messages:{hidup:'Ada alasan kecil untuk tersenyum yang mungkin terlewat. Cari sinar hangat dalam hal sederhana hari ini.',cinta:'Kehangatan tumbuh dari momen sederhana: obrolan jujur, tawa kecil, atau perhatian yang tulus.',mimpi:'Tunjukkan idemu dengan percaya diri. Antusiasmemu bisa mengundang kemungkinan baru.'},note:'Pesan kecil: rayakan dirimu, bahkan untuk hal kecil.'},
  {name:'The Empress',roman:'III',symbol:'❀',keywords:'Bertumbuh · merawat · berlimpah',messages:{hidup:'Kamu sedang bertumbuh dengan caramu sendiri. Seperti bunga, kamu tidak perlu mekar sesuai jadwal orang lain.',cinta:'Hubungan yang hangat memerlukan perhatian, termasuk hubunganmu dengan diri sendiri.',mimpi:'Beri ide-ide kecilmu tempat untuk tumbuh. Kamu tidak perlu menyempurnakannya dalam sehari.'},note:'Pesan kecil: makan enak dan istirahat juga bentuk sihir.'},
  {name:'The Fool',roman:'0',symbol:'✿',keywords:'Awal baru · rasa ingin tahu · berani',messages:{hidup:'Sebuah awal baru bisa sesederhana mencoba rute berbeda. Keingintahuanmu adalah teman yang baik.',cinta:'Tidak apa-apa membuka halaman baru dengan perlahan. Keberanian dan batas yang sehat bisa berjalan bersama.',mimpi:'Ada ruang untuk bereksperimen. Coba versi kecil dari sesuatu yang selama ini kamu tunda.'},note:'Pesan kecil: menjadi pemula itu bukan hal memalukan.'},
  {name:'The Magician',roman:'I',symbol:'✦',keywords:'Kreativitas · niat · kemampuan',messages:{hidup:'Kamu mungkin sudah punya lebih banyak bekal daripada yang kamu kira. Pilih satu hal dan mulailah dari sana.',cinta:'Kata-kata yang tulus bisa menjadi awal percakapan yang baik. Sampaikan dengan lembut dan jelas.',mimpi:'Ide membutuhkan tanganmu untuk menjadi nyata. Buat langkah pertama sekecil dan semudah mungkin.'},note:'Pesan kecil: kamu boleh belajar sambil jalan.'},
  {name:'The Lovers',roman:'VI',symbol:'♡',keywords:'Koneksi · pilihan · ketulusan',messages:{hidup:'Pilihan yang selaras dengan nilai-nilaimu mungkin terasa lebih ringan daripada pilihan yang sekadar terlihat sempurna.',cinta:'Koneksi yang indah dibangun bersama, bukan ditebak sendirian. Kejujuran kecil bisa berarti besar.',mimpi:'Kamu tidak harus mengerjakan semuanya sendiri. Temukan orang yang senang bertukar ide denganmu.'},note:'Pesan kecil: pilih apa yang membuatmu merasa dihargai.'},
  {name:'The Hermit',roman:'IX',symbol:'✵',keywords:'Jeda · kebijaksanaan · ruang diri',messages:{hidup:'Mengambil jeda bukan berarti tertinggal. Sedikit keheningan bisa membantumu mendengar apa yang kamu butuhkan.',cinta:'Luangkan waktu untuk memahami batas dan keinginanmu. Kedekatan yang sehat juga memberi ruang.',mimpi:'Mundur sebentar untuk melihat gambaran besarnya boleh banget. Kamu bisa kembali dengan pikiran lebih jernih.'},note:'Pesan kecil: kamu tidak harus selalu tersedia untuk semua orang.'},
  {name:'Wheel of Fortune',roman:'X',symbol:'✺',keywords:'Perubahan · siklus · kemungkinan',messages:{hidup:'Hal-hal bergerak dalam siklus. Bila hari ini terasa berat, ingat bahwa satu halaman bukan keseluruhan cerita.',cinta:'Suasana bisa berubah saat kamu mencoba pendekatan baru. Pelan-pelan, tanpa memaksa hasilnya.',mimpi:'Kesempatan kadang datang dalam bentuk yang berbeda dari rencana. Tetap terbuka sambil memilih dengan bijak.'},note:'Pesan kecil: perubahan tidak harus dihadapi sendirian.'},
  {name:'Strength',roman:'VIII',symbol:'✷',keywords:'Keberanian · kelembutan · hati',messages:{hidup:'Kekuatanmu tidak harus selalu keras. Bersikap lembut kepada diri sendiri juga membutuhkan keberanian.',cinta:'Kamu boleh peduli pada orang lain tanpa mengabaikan kebutuhanmu. Kelembutan dan batas bisa berteman.',mimpi:'Satu usaha kecil lagi boleh dicoba, tapi kamu juga boleh beristirahat. Ketekunan bukan perlombaan.'},note:'Pesan kecil: kamu sudah melewati banyak hal.'},
  {name:'Temperance',roman:'XIV',symbol:'❋',keywords:'Keseimbangan · kesabaran · harmoni',messages:{hidup:'Ada keindahan dalam menemukan ritme yang pas untukmu. Tidak semuanya harus dilakukan sekaligus.',cinta:'Hubungan yang hangat memberi ruang untuk mendengar dan didengar. Perlahan-lahan saja.',mimpi:'Campurkan semangat dengan kesabaran. Rencana yang bisa dijalani lebih berguna daripada yang sempurna.'},note:'Pesan kecil: ambil napas, kamu tidak sedang terlambat.'},
  {name:'The World',roman:'XXI',symbol:'✧',keywords:'Perjalanan · pencapaian · bab baru',messages:{hidup:'Lihat sejauh mana kamu sudah melangkah. Ada sesuatu yang pantas dirayakan sebelum bab berikutnya dimulai.',cinta:'Setiap hubungan mengajarkan sesuatu tentang dirimu. Bawa pelajarannya, dan tinggalkan beban yang tak perlu.',mimpi:'Satu tahap mungkin selesai, membuka ruang untuk ide baru. Nikmati pencapaianmu sebelum bergegas.'},note:'Pesan kecil: cerita ini milikmu, nikmati setiap babnya.'}
];
const cardButtons = [...document.querySelectorAll('.card-choice')];
const topicButtons = [...document.querySelectorAll('.intent')];
const cardsElement = document.getElementById('cards');
const result = document.getElementById('result');
const chooseLabel = document.querySelector('.choose-label');
let topic = 'hidup';
let hand = [];
function randomIndex(max) {
  if (globalThis.crypto?.getRandomValues) {const range = 0x100000000; const limit = range - range % max; const value = new Uint32Array(1); do { crypto.getRandomValues(value); } while (value[0] >= limit); return value[0] % max;}
  return Math.floor(Math.random() * max);
}
function deal() {
  const pool = deck.slice(); hand = [];
  for (let i = 0; i < 3; i++) hand.push(pool.splice(randomIndex(pool.length), 1)[0]);
  result.hidden = true; result.replaceChildren(); cardsElement.hidden = false; chooseLabel.hidden = false;
}
function el(tag, className, content) {const node=document.createElement(tag); if(className)node.className=className; if(content!==undefined)node.textContent=content;return node;}
function showCard(index) {
  const card=hand[index]; if(!card)return;
  const illustration=el('div','result-card'); illustration.setAttribute('aria-hidden','true');
  illustration.append(el('span','roman',card.roman),el('span','symbol',card.symbol),el('span','card-title',card.name.toUpperCase()));
  const copy=el('div','result-copy');
  const heading=el('h3','',card.name); heading.id='result-title';
  const retry=el('button','button button-gold','✦   Pilih kartu lagi  ↗');retry.type='button';
  retry.addEventListener('click',()=>{deal();cardButtons[0].focus({preventScroll:true});cardsElement.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});});
  copy.append(el('div','result-label','03 / PESAN UNTUKMU'),heading,el('div','keywords',card.keywords),el('p','message',card.messages[topic]),el('p','little-note',card.note),retry);
  result.replaceChildren(illustration,copy); result.setAttribute('aria-labelledby','result-title');
  cardsElement.hidden=true;chooseLabel.hidden=true;result.hidden=false;
  result.focus({preventScroll:true});result.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
topicButtons.forEach(button=>button.addEventListener('click',()=>{
  if(topic===button.dataset.topic)return;
  topic=button.dataset.topic;topicButtons.forEach(item=>{const active=item===button;item.classList.toggle('selected',active);item.setAttribute('aria-pressed',String(active));});deal();
}));
cardButtons.forEach(button=>button.addEventListener('click',()=>showCard(Number(button.dataset.card))));
deal();
