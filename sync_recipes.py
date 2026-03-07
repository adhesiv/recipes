#!/usr/bin/env python3
"""
Sync recipes from Notion to Markdown files
Runs daily at 3 AM to keep recipe site up to date
"""

import os
import sys
import json
from datetime import datetime
from pathlib import Path
from notion_client import Client

# Notion credentials (from environment variables)
NOTION_TOKEN = os.getenv("NOTION_TOKEN", "")
RECIPES_DB_ID = os.getenv("RECIPES_DB_ID", "7f9c9a7b-a17a-49db-abb4-8ac16da7e187")  # Updated 2026-03-07

if not NOTION_TOKEN:
    print("❌ NOTION_TOKEN environment variable not set")
    print("   Set it with: export NOTION_TOKEN='your-token-here'")
    sys.exit(1)

# Output directory
DOCS_DIR = Path(__file__).parent / "docs"
RECIPES_DIR = DOCS_DIR / "recipes"

notion = Client(auth=NOTION_TOKEN)

def safe_filename(name):
    """Convert recipe name to safe filename"""
    return name.lower().replace(' ', '-').replace('(', '').replace(')', '').replace('/', '-')

def get_text_content(rich_text_array):
    """Extract plain text from Notion rich text"""
    if not rich_text_array:
        return ""
    return "".join([item["plain_text"] for item in rich_text_array])

def get_select_value(select_obj):
    """Extract value from Notion select property"""
    if not select_obj:
        return None
    return select_obj.get("name")

def get_multi_select_values(multi_select_array):
    """Extract values from Notion multi-select property"""
    if not multi_select_array:
        return []
    return [item["name"] for item in multi_select_array]

def get_checkbox_value(checkbox_obj):
    """Extract boolean from Notion checkbox"""
    return checkbox_obj if isinstance(checkbox_obj, bool) else False

def get_number_value(number_obj):
    """Extract number from Notion number property"""
    return number_obj if number_obj is not None else 0

def format_recipe_markdown(recipe_data):
    """Generate markdown content for a recipe"""
    name = recipe_data["name"]
    cuisine = recipe_data["cuisine"] or "Uncategorized"
    cook_time = recipe_data["cook_time"] or "Not specified"
    servings = recipe_data["servings"] or 4
    cost = recipe_data["cost_per_serving"] or 0
    soccer_night = recipe_data["soccer_night"]
    leftover_friendly = recipe_data["leftover_friendly"]
    equipment = recipe_data["equipment"] or []
    jayson_rating = recipe_data["jayson_rating"] or "Not Rated"
    wife_rating = recipe_data["wife_rating"] or "Not Rated"
    ingredients = recipe_data["ingredients"] or "Not provided"
    instructions = recipe_data["instructions"] or "Not provided"
    source_url = recipe_data["source_url"] or ""
    
    # Build markdown
    md = f"# {name}\n\n"
    
    # Info box
    md += "!!! info \"Recipe Info\"\n"
    md += f"    ⏱️ **Cook Time:** {cook_time}  \n"
    md += f"    👥 **Servings:** {servings}  \n"
    md += f"    💰 **Cost:** ${cost:.2f}/serving  \n"
    md += f"    🍽️ **Cuisine:** {cuisine}  \n"
    
    if soccer_night:
        md += "    ⚽ **Soccer Night:** ✅ Yes  \n"
    
    if leftover_friendly:
        md += "    📦 **Leftover Friendly:** ✅ Yes  \n"
    
    md += "\n"
    
    # Ratings
    md += "## Ratings\n\n"
    md += f"- **Jayson:** {jayson_rating}\n"
    md += f"- **Wife:** {wife_rating}\n\n"
    
    # Equipment
    if equipment:
        md += "## Equipment\n\n"
        for eq in equipment:
            md += f"- {eq}\n"
        md += "\n"
    
    # Ingredients
    md += "## Ingredients\n\n"
    # Parse ingredients (assuming comma-separated or newline-separated)
    ingredient_lines = ingredients.replace(',', '\n').split('\n')
    for ing in ingredient_lines:
        ing = ing.strip()
        if ing:
            md += f"- [ ] {ing}\n"
    md += "\n"
    
    # Instructions/Steps
    md += "## Steps\n\n"
    
    # Parse instructions into steps
    # Handle multiple formats:
    # - "1. xxx 2. xxx 3. xxx" (all in one line)
    # - "1. xxx\n2. xxx\n3. xxx" (newline-separated)
    # - Paragraphs (split into separate steps)
    
    import re
    
    # Try to split on numbered steps (1., 2., etc.)
    step_pattern = r'(\d+)\.\s+'
    parts = re.split(step_pattern, instructions)
    
    # If we found numbered steps
    if len(parts) > 2:
        # parts will be ['', '1', 'text', '2', 'text', ...]
        step_num = 1
        for i in range(1, len(parts), 2):
            if i + 1 < len(parts):
                step_text = parts[i + 1].strip()
                if step_text:
                    md += f'??? note "Step {step_num}"\n'
                    md += f'    {step_text}\n\n'
                    step_num += 1
    else:
        # No numbered steps found, split by newlines
        instruction_lines = instructions.split('\n')
        step_num = 1
        
        for line in instruction_lines:
            line = line.strip()
            if not line:
                continue
            
            md += f'??? note "Step {step_num}"\n'
            md += f'    {line}\n\n'
            step_num += 1
    
    # Source
    if source_url:
        md += f"## Source\n\n"
        md += f"[Original Recipe]({source_url})\n\n"
    
    # Footer
    md += "---\n\n"
    md += f"*Last synced: {datetime.now().strftime('%Y-%m-%d %H:%M UTC')}*\n"
    
    # Add cooking mode button placeholder
    md += "\n<button class=\"cooking-mode-toggle\" onclick=\"window.cookingMode.enter()\">👨‍🍳 Start Cooking Mode</button>\n"
    
    return md

def fetch_all_recipes():
    """Fetch all recipes from Notion"""
    print("Fetching recipes from Notion...")
    
    try:
        # Use search instead of query (works with current permissions)
        search_response = notion.search(
            filter={"property": "object", "value": "page"}
        )
        
        # Filter for pages in our database
        all_pages = search_response.get("results", [])
        db_pages = [p for p in all_pages if p.get("parent", {}).get("database_id") == RECIPES_DB_ID]
        
        recipes = []
        
        for page in db_pages:
            # Get full page details
            page_details = notion.pages.retrieve(page_id=page["id"])
            props = page_details["properties"]
            
            recipe_data = {
                "id": page["id"],
                "name": get_text_content(props.get("Name", {}).get("title", [])),
                "cuisine": get_select_value(props.get("Cuisine", {}).get("select")),
                "cook_time": get_select_value(props.get("Cook Time", {}).get("select")),
                "equipment": get_multi_select_values(props.get("Equipment", {}).get("multi_select", [])),
                "jayson_rating": get_select_value(props.get("Jayson Rating", {}).get("select")),
                "wife_rating": get_select_value(props.get("Wife Rating", {}).get("select")),
                "leftover_friendly": get_checkbox_value(props.get("Leftover Friendly", {}).get("checkbox")),
                "soccer_night": get_checkbox_value(props.get("Soccer Night", {}).get("checkbox")),
                "servings": get_number_value(props.get("Servings", {}).get("number")),
                "cost_per_serving": get_number_value(props.get("Cost Per Serving", {}).get("number")),
                "ingredients": get_text_content(props.get("Ingredients", {}).get("rich_text", [])),
                "instructions": get_text_content(props.get("Instructions", {}).get("rich_text", [])),
                "source_url": props.get("Source URL", {}).get("url", ""),
            }
            
            recipes.append(recipe_data)
        
        print(f"✅ Fetched {len(recipes)} recipes")
        return recipes
        
    except Exception as e:
        print(f"❌ Error fetching recipes: {e}")
        return []

def write_recipe_files(recipes):
    """Write recipe markdown files organized by cuisine"""
    print("\nWriting recipe files...")
    
    # Create cuisine directories
    cuisines = {}
    for recipe in recipes:
        cuisine = recipe["cuisine"] or "Uncategorized"
        if cuisine not in cuisines:
            cuisines[cuisine] = []
        cuisines[cuisine].append(recipe)
    
    # Write recipes
    written = 0
    for cuisine, cuisine_recipes in cuisines.items():
        cuisine_dir = RECIPES_DIR / safe_filename(cuisine)
        cuisine_dir.mkdir(parents=True, exist_ok=True)
        
        # Write cuisine index
        index_content = f"# {cuisine} Recipes\n\n"
        index_content += f"Found {len(cuisine_recipes)} {cuisine.lower()} recipes.\n\n"
        
        for recipe in cuisine_recipes:
            filename = safe_filename(recipe["name"]) + ".md"
            filepath = cuisine_dir / filename
            
            # Generate markdown
            md_content = format_recipe_markdown(recipe)
            
            # Write file
            filepath.write_text(md_content)
            written += 1
            print(f"  ✅ {recipe['name']}")
            
            # Add to index
            cook_time = recipe["cook_time"] or "Not specified"
            cook_time_icon = "⚡" if cook_time and "quick" in cook_time.lower() else "🕐"
            cost = recipe["cost_per_serving"] or 0
            cost_icon = "💰" if cost > 5 else "💵"
            index_content += f"- [{recipe['name']}]({safe_filename(recipe['name'])}.md) {cook_time_icon} {cook_time} {cost_icon} ${cost:.2f}\n"
        
        # Write cuisine index
        (cuisine_dir / "index.md").write_text(index_content)
    
    print(f"\n✅ Wrote {written} recipe files")
    return written

def generate_indexes():
    """Generate special index pages (quick meals, soccer nights, etc.)"""
    print("\nGenerating index pages...")
    
    recipes = fetch_all_recipes()
    
    # Quick meals index
    quick_dir = RECIPES_DIR / "quick"
    quick_dir.mkdir(parents=True, exist_ok=True)
    
    quick_recipes = [r for r in recipes if r["cook_time"] and "quick" in r["cook_time"].lower()]
    quick_content = "# Quick Meals (<30 min)\n\n"
    quick_content += f"Perfect for busy weeknights! Found {len(quick_recipes)} quick recipes.\n\n"
    
    for recipe in quick_recipes:
        cuisine = recipe["cuisine"] or "Uncategorized"
        filename = safe_filename(recipe["name"])
        cost = recipe['cost_per_serving'] or 0
        quick_content += f"- [{recipe['name']}](../{safe_filename(cuisine)}/{filename}.md) - {cuisine} • ${cost:.2f}\n"
    
    (quick_dir / "index.md").write_text(quick_content)
    
    # Soccer night index
    soccer_dir = RECIPES_DIR / "soccer-night"
    soccer_dir.mkdir(parents=True, exist_ok=True)
    
    soccer_recipes = [r for r in recipes if r["soccer_night"]]
    soccer_content = "# Soccer Night Meals\n\n"
    soccer_content += f"Quick meals perfect for Monday/Wednesday/Friday when kids have practice. Found {len(soccer_recipes)} recipes.\n\n"
    
    for recipe in soccer_recipes:
        cuisine = recipe["cuisine"] or "Uncategorized"
        filename = safe_filename(recipe["name"])
        cook_time_display = recipe["cook_time"] or "Not specified"
        soccer_content += f"- [{recipe['name']}](../{safe_filename(cuisine)}/{filename}.md) - {cook_time_display} • {cuisine}\n"
    
    (soccer_dir / "index.md").write_text(soccer_content)
    
    print("✅ Generated index pages")

def main():
    print("="*60)
    print("RECIPE SYNC - Notion → Markdown")
    print("="*60)
    
    # Create directories
    RECIPES_DIR.mkdir(parents=True, exist_ok=True)
    
    # Fetch and write recipes
    recipes = fetch_all_recipes()
    
    if not recipes:
        print("❌ No recipes found")
        sys.exit(1)
    
    write_recipe_files(recipes)
    generate_indexes()
    
    print("\n" + "="*60)
    print("✅ SYNC COMPLETE")
    print("="*60)

if __name__ == "__main__":
    main()
