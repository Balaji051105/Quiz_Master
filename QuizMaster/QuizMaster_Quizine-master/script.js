class QuizApp {
    constructor() {
        this.questions = [];
        this.currentQuestionIndex = 0;
        this.score = 0;
        this.timeLimit = 30;
        this.timer = null;
        this.timeRemaining = 30;
        this.selectedAnswer = null;
        this.answered = false;
        this.startTime = null;
        this.questionTimes = [];
        
        this.initEventListeners();
    }

    initEventListeners() {
        document.getElementById('startQuiz').addEventListener('click', () => this.startQuiz());
        document.getElementById('nextQuestion').addEventListener('click', () => this.nextQuestion());
        document.getElementById('finishQuiz').addEventListener('click', () => this.showResults());
        document.getElementById('restartQuiz').addEventListener('click', () => this.restartQuiz());
    }

    async startQuiz() {
        const category = document.getElementById('category').value;
        const difficulty = document.getElementById('difficulty').value;
        const amount = document.getElementById('amount').value;
        this.timeLimit = parseInt(document.getElementById('timeLimit').value);

        // Show loading
        document.getElementById('loading').style.display = 'flex';
        document.getElementById('startQuiz').disabled = true;
        document.getElementById('errorMessage').style.display = 'none';

        try {
            // Build API URL
            let apiUrl = `https://opentdb.com/api.php?amount=${amount}&type=multiple`;
            if (category) apiUrl += `&category=${category}`;
            if (difficulty) apiUrl += `&difficulty=${difficulty}`;

            const response = await fetch(apiUrl);
            const data = await response.json();

            if (data.response_code === 0) {
                this.questions = data.results.map(q => ({
                    question: this.decodeHTML(q.question),
                    correct_answer: this.decodeHTML(q.correct_answer),
                    incorrect_answers: q.incorrect_answers.map(ans => this.decodeHTML(ans)),
                    category: this.decodeHTML(q.category),
                    difficulty: q.difficulty
                }));

                this.initQuiz();
            } else {
                throw new Error('No questions available for selected criteria');
            }
        } catch (error) {
            this.showError('Failed to load questions. Please try again.');
        } finally {
            document.getElementById('loading').style.display = 'none';
            document.getElementById('startQuiz').disabled = false;
        }
    }

    showError(message) {
        const errorEl = document.getElementById('errorMessage');
        errorEl.textContent = message;
        errorEl.style.display = 'block';
    }

    decodeHTML(html) {
        const txt = document.createElement('textarea');
        txt.innerHTML = html;
        return txt.value;
    }

    initQuiz() {
        this.currentQuestionIndex = 0;
        this.score = 0;
        this.questionTimes = [];
        
        document.getElementById('quizSetup').style.display = 'none';
        document.getElementById('quizContainer').style.display = 'block';
        document.getElementById('totalQuestions').textContent = this.questions.length;
        
        this.displayQuestion();
    }

    displayQuestion() {
        if (this.currentQuestionIndex >= this.questions.length) {
            this.showResults();
            return;
        }

        const question = this.questions[this.currentQuestionIndex];
        this.selectedAnswer = null;
        this.answered = false;
        this.startTime = Date.now();

        // Update UI
        document.getElementById('currentQuestion').textContent = this.currentQuestionIndex + 1;
        document.getElementById('currentScore').textContent = this.score;
        document.getElementById('questionText').textContent = question.question;
        
        // Update progress bar
        const progress = ((this.currentQuestionIndex) / this.questions.length) * 100;
        document.getElementById('progressFill').style.width = progress + '%';

        // Create shuffled options
        const options = [...question.incorrect_answers, question.correct_answer];
        this.shuffleArray(options);

        const optionsContainer = document.getElementById('optionsContainer');
        optionsContainer.innerHTML = '';

        options.forEach((option, index) => {
            const optionEl = document.createElement('div');
            optionEl.className = 'option';
            optionEl.textContent = option;
            optionEl.addEventListener('click', () => this.selectAnswer(option, optionEl));
            optionsContainer.appendChild(optionEl);
        });

        // Reset feedback and buttons
        document.getElementById('feedback').style.display = 'none';
        document.getElementById('nextQuestion').style.display = 'none';
        document.getElementById('finishQuiz').style.display = 'none';

        // Start timer
        this.startTimer();
    }

    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    selectAnswer(answer, optionEl) {
        if (this.answered) return;

        this.selectedAnswer = answer;
        
        // Highlight selected option
        document.querySelectorAll('.option').forEach(opt => opt.classList.remove('selected'));
        optionEl.classList.add('selected');

        this.checkAnswer();
    }

    checkAnswer() {
        if (!this.selectedAnswer || this.answered) return;

        this.answered = true;
        clearInterval(this.timer);

        // Record time taken
        const timeSpent = this.timeLimit - this.timeRemaining;
        this.questionTimes.push(timeSpent);

        const question = this.questions[this.currentQuestionIndex];
        const isCorrect = this.selectedAnswer === question.correct_answer;

        // Update score
        if (isCorrect) {
            this.score++;
        }

        // Show correct/incorrect styling
        document.querySelectorAll('.option').forEach(opt => {
            if (opt.textContent === question.correct_answer) {
                opt.classList.add('correct');
            } else if (opt.textContent === this.selectedAnswer && !isCorrect) {
                opt.classList.add('incorrect');
            }
        });

        // Show feedback
        const feedback = document.getElementById('feedback');
        feedback.className = `feedback ${isCorrect ? 'correct' : 'incorrect'}`;
        feedback.textContent = isCorrect ? 
            '✅ Correct! Well done!' : 
            `❌ Incorrect. The correct answer is: ${question.correct_answer}`;
        feedback.style.display = 'block';

        // Show next button or finish button
        if (this.currentQuestionIndex < this.questions.length - 1) {
            document.getElementById('nextQuestion').style.display = 'inline-block';
        } else {
            document.getElementById('finishQuiz').style.display = 'inline-block';
        }
    }

    startTimer() {
        this.timeRemaining = this.timeLimit;
        const timerEl = document.getElementById('timer');
        
        this.timer = setInterval(() => {
            this.timeRemaining--;
            timerEl.textContent = this.timeRemaining + 's';
            
            // Add warning class when time is running out
            if (this.timeRemaining <= 5) {
                timerEl.classList.add('warning');
            } else {
                timerEl.classList.remove('warning');
            }

            if (this.timeRemaining <= 0) {
                this.timeUp();
            }
        }, 1000);
    }

    timeUp() {
        if (this.answered) return;

        clearInterval(this.timer);
        this.answered = true;
        this.questionTimes.push(this.timeLimit);

        const question = this.questions[this.currentQuestionIndex];
        
        // Highlight correct answer
        document.querySelectorAll('.option').forEach(opt => {
            if (opt.textContent === question.correct_answer) {
                opt.classList.add('correct');
            }
        });

        // Show feedback
        const feedback = document.getElementById('feedback');
        feedback.className = 'feedback incorrect';
        feedback.textContent = `⏰ Time's up! The correct answer was: ${question.correct_answer}`;
        feedback.style.display = 'block';

        // Show next button or finish button
        if (this.currentQuestionIndex < this.questions.length - 1) {
            document.getElementById('nextQuestion').style.display = 'inline-block';
        } else {
            document.getElementById('finishQuiz').style.display = 'inline-block';
        }
    }

    nextQuestion() {
        this.currentQuestionIndex++;
        this.displayQuestion();
    }

    showResults() {
        clearInterval(this.timer);
        
        document.getElementById('quizContainer').style.display = 'none';
        document.getElementById('resultsContainer').style.display = 'block';

        // Calculate results
        const totalQuestions = this.questions.length;
        const percentage = Math.round((this.score / totalQuestions) * 100);
        const avgTime = this.questionTimes.length > 0 ? 
            Math.round(this.questionTimes.reduce((a, b) => a + b, 0) / this.questionTimes.length) : 0;

        // Update UI
        document.getElementById('finalScore').textContent = `${percentage}%`;
        document.getElementById('correctAnswers').textContent = this.score;
        document.getElementById('totalAnswered').textContent = totalQuestions;
        document.getElementById('accuracy').textContent = percentage + '%';
        document.getElementById('avgTime').textContent = avgTime + 's';
    }

    restartQuiz() {
        // Reset all screens
        document.getElementById('resultsContainer').style.display = 'none';
        document.getElementById('quizSetup').style.display = 'block';
        
        // Reset timer display
        document.getElementById('timer').classList.remove('warning');
        
        // Clear any error messages
        document.getElementById('errorMessage').style.display = 'none';
    }
}

// Initialize the quiz app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const quizApp = new QuizApp();
});