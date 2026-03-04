# Family Recipe Kitchen 🍽️

Mobile-optimized recipe site with Cooking Mode for hands-free cooking.

## 🚀 Features

- **Cooking Mode** - Large text, step-by-step, voice control
- **Mobile First** - Optimized for phones in the kitchen
- **Voice Control** - Hands-free navigation ("next step", "previous", etc.)
- **Screen Always On** - Wake Lock API keeps screen active
- **Daily Auto-Sync** - Pulls recipes from Notion at 3 AM UTC
- **GitHub Pages** - Free, fast hosting

## 📱 Live Site

**URL:** https://adhesiv.github.io/recipes/

Bookmark this on your phone home screen for quick access!

## 🛠️ Tech Stack

- **Frontend:** Material for MkDocs (static site generator)
- **Backend:** Notion (recipe database)
- **Hosting:** GitHub Pages
- **Sync:** GitHub Actions (daily at 3 AM)
- **APIs:** Web Speech API, Wake Lock API

## 🔄 How It Works

```
Notion Database (recipes stored here)
    ↓ sync_recipes.py (runs daily)
Markdown Files (docs/recipes/)
    ↓ mkdocs build
Static HTML Site (site/)
    ↓ GitHub Pages
Your Phone (kitchen!)
```

## 🏗️ Local Development

### Setup

```bash
# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install mkdocs-material notion-client requests

# Sync recipes from Notion
python3 sync_recipes.py

# Serve locally
mkdocs serve
```

Visit http://localhost:8000

### Build for Production

```bash
mkdocs build --clean
```

## 📁 Project Structure

```
recipes-site/
├── docs/                      # Source content
│   ├── index.md              # Homepage
│   ├── this-week.md          # Weekly meal plan
│   ├── about.md              # About page
│   ├── recipes/              # Recipe markdown files (auto-generated)
│   │   ├── chinese/
│   │   ├── thai/
│   │   ├── mexican/
│   │   └── ...
│   ├── javascripts/          # Custom JS
│   │   ├── cooking-mode.js   # Step-by-step interface
│   │   └── voice-control.js  # Voice commands
│   └── stylesheets/          # Custom CSS
│       ├── cooking-mode.css
│       └── extra.css
├── mkdocs.yml                # Site configuration
├── sync_recipes.py           # Notion → Markdown sync
└── .github/workflows/        # CI/CD
    └── deploy.yml            # Auto-deploy to GitHub Pages
```

## 🔑 Environment Variables

Set in GitHub repository secrets:

- `NOTION_TOKEN` - Notion integration token (internal use only)

## 🎤 Voice Commands

When in Cooking Mode:

- "Next step" / "Continue"
- "Previous" / "Go back"
- "Repeat" / "Read that again"
- "Timer 5 minutes"
- "Exit" / "Done"

## 📅 Auto-Update Schedule

- **Daily at 3 AM UTC**: Syncs recipes from Notion
- **On push to main**: Deploys immediately
- **Manual**: Trigger workflow from GitHub Actions tab

## 🚀 Deployment

Automatically deploys to GitHub Pages via GitHub Actions.

### Manual Deploy

```bash
# Build site
mkdocs build --clean

# Deploy
mkdocs gh-deploy
```

## 📝 Adding Recipes

Recipes are managed in Notion. The sync script automatically:

1. Fetches all recipes from Notion database
2. Generates markdown files organized by cuisine
3. Creates index pages (Quick Meals, Soccer Nights, etc.)
4. Commits changes to repository
5. Triggers GitHub Pages rebuild

## 🐛 Troubleshooting

**Voice control not working?**
- Only works in HTTPS (GitHub Pages) or localhost
- Check browser console for errors
- Try Chrome/Safari (best support)

**Cooking mode button missing?**
- Check if recipe has step-by-step instructions
- Make sure JavaScript is enabled
- Try refreshing the page

**Screen turns off?**
- Wake Lock API may not be supported in your browser
- Try Chrome/Edge on Android or Safari on iOS

## 📄 License

Personal use only. Recipes may be from various sources.

## 🙏 Credits

- [Material for MkDocs](https://squidfunk.github.io/mkdocs-material/)
- [Notion API](https://developers.notion.com/)
- Web Speech API & Wake Lock API

---

**Built by Dobby 🧦 for the Jayson family**  
*Last updated: March 4, 2026*
