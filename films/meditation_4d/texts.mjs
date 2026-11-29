// Three other narrations of films/meditation_4d/meditation_4d.json, in the same cloned voice, over the same
// picture: the clips and their captions stay as they are, and the captions keep the author's own phrases. So
// each text is a second layer over them, in its own relation to the words on the screen:
//   QUESTIONS: the voice only asks; the caption on the screen is the answer to each question.
//   EVENING: the practice lived through on one ordinary evening at home, in the first person: the screen
//            gives the instruction, the voice is someone doing it.
//   PICTURE: what the simulation draws and the numbers it draws it by; the meaning stays in the captions.
// Each text speaks the film's lines by their names, so every clip waits for its own length. A cue is
// 'clip word|word of this text': the clip looks the second up by its own word (the one it asks for in the
// author's line), and the voice hears it as this text's word; a clip word with no counterpart here is left out,
// and the clip falls back on its share of the line.

export const QUESTIONS = {
  tag: '[softly, really asking, leaving room for an answer]',
  lines: {
    title: 'Куда переходить, если дальше этой стены ничего не видно?',
    only: 'Кто остаётся в середине, когда Земля уходит за край кадра?',
    inside: 'Если внутри этого нет, откуда оно возьмётся в материи?',
    two: 'Сколько состояний нужно, чтобы реальность стала новой?',
    first: 'Какое первое?',
    slow: 'Куда ты торопишься, если решение может подождать до завтра?',
    offer: 'Что делать с тем, что тебе предлагают со стороны?',
    ignore: 'А если не входит?',
    practice: 'С чего это начинается каждый день?',
    not: 'На чём держать внимание, если не на деньгах и не на шуме воды?',
    truth: 'А что у тебя есть прямо сейчас, кроме вдоха и тела?',
    do: 'Чего ты ждёшь?',
    second: 'А второе?',
    wish: 'Чего ты хочешь на самом деле?',
    already: 'А если то, чего ты хочешь, уже есть, и ты просто на это не смотришь?',
    willbe: 'Что тогда помешает этому случиться?',
    fix: 'Чем удержать это состояние, когда настроение уйдёт?',
    amen: 'Договорились?',
    focus: 'О чём ты думаешь утром, до того как взять телефон?',
    how: 'Своими руками?',
    life: 'А жизнь у тебя одна?',
    act: 'Что ты сделаешь сегодня?'
  },
  cues: {
    only: ['реальности|земля'],
    inside: ['внутри|внутри', 'материи|материи'],
    slow: ['торопишься|торопишься', 'медленно|завтра'],
    offer: ['это|предлагают'],
    ignore: ['игнорируй|входит'],
    practice: ['начинай|начинается'],
    not: ['купюру|деньгах', 'водопада|воды'],
    truth: ['дыхание|вдоха', 'ощущения|тела'],
    do: ['сделай|ждёшь'],
    already: ['уже|уже'],
    willbe: ['будет|случиться'],
    fix: ['закрепление|удержать'],
    focus: ['фокус|думаешь']
  }
}

export const EVENING = {
  tag: '[plain and a little tired, an ordinary evening at home]',
  tags: {
    ignore: '[dry, almost amused]',
    amen: '[quietly, with certainty]'
  },
  lines: {
    title: 'Вечер. Я выключаю свет и закрываю ноутбук.',
    only: 'В комнате остаёмся только я и гул холодильника.',
    inside: 'Квартиру, о которой я думаю, сначала нужно увидеть внутри. Иначе ей неоткуда взяться в материи.',
    two: 'У меня два состояния, и я их различаю.',
    first: 'Первое — тихое.',
    slow: 'Я не тороплюсь. Ответ на письмо подождёт до утра.',
    offer: 'Приходит сообщение: «Вам одобрена кредитная карта». Это входит в мою новую реальность?',
    ignore: 'Нет. Смахиваю.',
    practice: 'Сажусь на пол и начинаю медитировать.',
    not: 'Не думая о зарплате и не под ролик «шум водопада, десять часов»,',
    truth: 'а на то, что есть: вдох, выдох, челюсть сжата — отпускаю.',
    do: 'Десять минут. Делаю.',
    second: 'Второе — постулирование.',
    wish: 'Я называю, чего хочу.',
    already: 'Квартира с окнами на восток. Я в ней уже живу.',
    willbe: 'Так и будет.',
    fix: 'Знание держит это, даже когда настроение падает.',
    amen: 'Да будет так.',
    focus: 'Утром, до телефона, я задаю себе вопросы.',
    how: 'Как мне самому создать свою реальность?',
    life: 'Как я хочу прожить эту жизнь?',
    act: 'Встаю и иду ставить чайник.'
  },
  cues: {
    only: ['реальности|комнате'],
    inside: ['внутри|внутри', 'материи|материи'],
    slow: ['торопишься|тороплюсь', 'медленно|подождёт'],
    offer: ['это|это'],
    ignore: ['игнорируй|смахиваю'],
    practice: ['начинай|начинаю'],
    not: ['купюру|зарплате', 'водопада|водопада'],
    truth: ['дыхание|вдох', 'ощущения|челюсть'],
    do: ['сделай|делаю'],
    already: ['уже|уже'],
    willbe: ['будет|будет'],
    fix: ['закрепление|держит'],
    focus: ['фокус|телефона']
  }
}

// Every number here is the scene's own or a measured one: the light of the microwave background has travelled
// 13.8 billion years; "you" is a ball 1.7 m tall; a red blood cell is about 8 microns across; a hydrogen atom
// (0.53·10^-10 m) is about 60 000 times its nucleus (0.84·10^-15 m); clip 2 slows the scene's time to 0.35;
// clip 4 breathes in for 4 s and out for 6; the sheet's dent draws how much clocks are slowed; clip 6 pulls back
// from a frame of 10^0.7 m to one of 10^26 m
export const PICTURE = {
  tag: '[plain and matter-of-fact]',
  lines: {
    title: 'Это край наблюдаемой Вселенной. Свет от него шёл к нам почти четырнадцать миллиардов лет.',
    only: 'Камера опускается мимо Солнца и Земли к шару высотой с человека, метр семьдесят.',
    inside: 'Внутрь: клетка крови шириной восемь микрон, потом атом водорода, у которого ядро в шестьдесят тысяч раз меньше самого атома.',
    two: 'Дальше два режима одной сцены.',
    first: 'Первый.',
    slow: 'Притяжение и закрутка собирают вещество в кольцо, а время сцены идёт втрое медленнее.',
    offer: 'Пять звёзд на вытянутых орбитах подходят к ядру и уходят обратно.',
    ignore: 'Ни одну из них ядро не захватывает.',
    practice: 'Камера медленно подходит ближе.',
    not: 'Тот же поток частиц, только притяжение выключено, и он идёт сквозь кадр прямо.',
    truth: 'Камера подходит на вдохе, четыре секунды, и отходит на выдохе, шесть. Прожилки ядра светлеют со вдохом.',
    do: 'Дыши вместе с ней.',
    second: 'Второй режим.',
    wish: 'Масса и пространство вокруг неё.',
    already: 'Сетка — это пространство. Воронку в нём делает масса ядра, и она была здесь всё время.',
    willbe: 'Вещество скатывается по ней к ядру.',
    fix: 'Камера поднимается, воронка становится кольцами. Чем ближе к центру, тем медленнее там идут часы.',
    amen: 'Время сцены остановлено.',
    focus: 'Кадр снова сужается до ядра.',
    how: 'Из него выходит поток вещества, в масштабе человека.',
    life: 'Камера отходит, и поток уменьшается вместе с ядром.',
    act: 'Двадцать пять порядков спустя от ядра остаётся точка в центре паутины галактик.'
  },
  cues: {
    only: ['реальности|земли'],
    inside: ['внутри|внутрь', 'материи|атом'],
    slow: ['торопишься|время', 'медленно|медленнее'],
    offer: ['это|подходят'],
    ignore: ['игнорируй|захватывает'],
    practice: ['начинай|подходит'],
    not: ['купюру|притяжение', 'водопада|прямо'],
    truth: ['дыхание|вдохе', 'ощущения|прожилки'],
    do: ['сделай|дыши'],
    already: ['уже|была'],
    willbe: ['будет|ядру'],
    fix: ['закрепление|поднимается'],
    focus: ['фокус|сужается']
  }
}
