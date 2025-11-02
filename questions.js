// questions.js
const hintIcon = document.getElementById("hintIcon");
const anonText = document.getElementById("anonText");

// 50 questions
const questions = [
  "What's your favorite hobby?",
  "What's a secret talent you have?",
  "If you could travel anywhere, where would you go?",
  "What's your favorite childhood memory?",
  "What's one thing you've always wanted to try?",
  "What's your favorite book or movie?",
  "What's your dream job?",
  "What's a skill you wish you had?",
  "If you could meet any famous person, who would it be?",
  "What's your favorite food?",
  "What's a memorable vacation you've had?",
  "Do you prefer mornings or nights?",
  "What's a fear you’ve overcome?",
  "What's your favorite music genre?",
  "What's one habit you want to start?",
  "Do you believe in luck?",
  "What's your favorite season and why?",
  "If you could have a superpower, what would it be?",
  "What's the best advice you’ve ever received?",
  "What's a guilty pleasure you enjoy?",
  "What's your favorite way to relax?",
  "If you won the lottery, what's the first thing you'd do?",
  "What's a goal you're currently working on?",
  "What's a hobby you’ve never tried but want to?",
  "Do you prefer cats or dogs?",
  "What's your favorite holiday?",
  "What's the most unusual food you've tried?",
  "What's a place that makes you feel peaceful?",
  "What's your favorite childhood game?",
  "What's the last movie or show you watched?",
  "Do you believe in fate?",
  "What's the best gift you've ever received?",
  "What's your favorite color and why?",
  "What's a small thing that makes you happy?",
  "What's a skill you’re proud of?",
  "What's your favorite type of weather?",
  "What's your favorite dessert?",
  "If you could change one thing about the world, what would it be?",
  "Do you prefer the mountains or the beach?",
  "What's your favorite sport or activity?",
  "What's a favorite quote or saying?",
  "What's the last thing that made you laugh?",
  "If you could time travel, would you go to the past or future?",
  "What's your favorite childhood book?",
  "What's a hobby that relaxes you the most?",
  "Do you enjoy surprises?",
  "What's your favorite type of music or artist?",
  "What's one thing that always motivates you?",
  "What's the most adventurous thing you've done?",
  "What's a talent you admire in others?",
  "If you could live anywhere, where would it be?"
];

// Deck to track unused questions
let hintDeck = [...questions];

function getRandomQuestion() {
  if (hintDeck.length === 0) {
    hintDeck = [...questions]; // Reset deck if all used
  }
  const index = Math.floor(Math.random() * hintDeck.length);
  const question = hintDeck[index];
  hintDeck.splice(index, 1); // Remove from deck
  return question;
}

// Event listener
hintIcon.addEventListener("click", () => {
  const question = getRandomQuestion();
  anonText.value = question; // Replace previous content with new question
});