# CCNA.GRID — Study Hub

Dark-themed CCNA study site with progressive quizzes and flashcards.

## Files
```
ccna-hub/
├── index.html          ← main page
├── css/style.css       ← all styling
├── js/app.js           ← all logic
└── data/questions.js   ← all quiz & flashcard data
```

## How to Publish on GitHub Pages

1. Create a new repo on GitHub: github.com → New repository → name it `ccna-hub`
2. Open VS Code terminal and run:
   ```
   cd ccna-hub
   git init
   git add .
   git commit -m "initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/ccna-hub.git
   git push -u origin main
   ```
3. Go to the repo on GitHub → Settings → Pages → Source: Deploy from branch → Branch: main → / (root) → Save
4. Wait ~60 seconds — your site will be live at: https://YOUR_USERNAME.github.io/ccna-hub

## Adding More Questions
Edit `data/questions.js` — each question follows this format:
```js
{ cat: "CATEGORY", q: "Question text?", opts: ["A","B","C","D"], ans: 0, exp: "Explanation here." }
// ans = index of correct option (0-3)
```
