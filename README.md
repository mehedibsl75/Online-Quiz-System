# Testbook — Online Quiz System

A complete, responsive online quiz application built with **HTML5, CSS3, Vanilla JavaScript, JSON, and LocalStorage**. No framework or backend is required.

## Features

- Home, category, quiz-selection, instruction, quiz, result, review, and history screens
- 8 categories with realistic sample questions
- JSON-driven question bank
- Multiple-choice answers with persistent selection
- Previous/next navigation and question jump navigation
- Real-time countdown timer with automatic submission
- Automatic score, percentage, correct/incorrect/unanswered calculation
- Result feedback and detailed answer explanations
- Quiz retake/restart
- LocalStorage history with up to 50 recent results
- Active quiz progress survives refresh
- Invalid LocalStorage data is safely reset
- Duplicate submission protection
- Confirmation modal for unfinished submissions
- Empty, loading, and error states
- Responsive desktop/tablet/mobile layout
- Accessible buttons, labels, keyboard-friendly controls, reduced-motion support
- SEO-friendly metadata and favicon
- No external dependencies

## Run locally

Because the app loads `data/quizzes.json` with `fetch()`, use a local web server rather than opening `index.html` with `file://`.

### Option A — VS Code

Install the **Live Server** extension, then right-click `index.html` → **Open with Live Server**.

### Option B — Python

From the project folder:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

### Option C — Node

If you have `npx`:

```bash
npx serve .
```

## Customize the quizzes

Edit `data/quizzes.json`. Each quiz contains:

```json
{
  "id": "my-quiz",
  "title": "My Quiz",
  "description": "A quiz description.",
  "duration": 300,
  "questions": [
    {
      "question": "Question text?",
      "options": ["A", "B", "C", "D"],
      "answer": 1,
      "explanation": "Why B is correct.",
      "difficulty": "Easy"
    }
  ]
}
```

`answer` is the **zero-based** option index. The application logic does not need to change when adding categories, quizzes, or questions.

## LocalStorage keys

- `testbook.history.v1` — completed quiz results
- `testbook.progress.v1` — active quiz progress
- `testbook.preferences.v1` — reserved for future user preferences
- `testbook.lastQuiz.v1` — last selected quiz

Use the **Clear history** action on the History page to reset saved results.

## GitHub Pages deployment

1. Create a new GitHub repository.
2. Upload all project files, keeping the `data/` and `assets/` folders.
3. Go to **Settings → Pages**.
4. Choose **Deploy from a branch**.
5. Select the main branch and `/ (root)`.
6. Save and wait for the Pages build.
7. Open the generated GitHub Pages URL.

The project uses relative paths, so it works from a GitHub Pages project subdirectory.

## Suggested production checks

Before publishing, test:
- desktop and mobile layouts
- refresh during an active quiz
- timer reaching zero
- submitting with unanswered questions
- submitting twice quickly
- clearing history
- invalid/corrupted LocalStorage values
- direct navigation to invalid hashes
- all eight categories and every quiz
