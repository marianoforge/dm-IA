# SRD 5.2 Data

Place your SRD 5.2 markdown files here for ingestion into Pinecone.

## Getting the SRD

The Systems Reference Document (SRD) 5.2 is available for free from:

- [D&D Beyond SRD](https://www.dndbeyond.com/resources/1781-systems-reference-document-srd)
- [Wizards of the Coast SRD](https://dnd.wizards.com/resources/systems-reference-document)

## File Structure

Organize the content into separate markdown files by topic:

```
data/srd/
├── combat.md          # Combat rules, actions, attacks
├── spellcasting.md    # Spellcasting rules, spell list
├── conditions.md      # Condition descriptions
├── abilities.md       # Ability scores, skills, checks
├── equipment.md       # Weapons, armor, gear
├── adventuring.md     # Movement, resting, environment
├── monsters.md        # Monster stat blocks (optional)
└── ...
```

## Format

Each file should be in markdown format with proper headers:

```markdown
# Combat

## Making an Attack

Whether you're striking with a melee weapon, firing a weapon at range...

### Attack Rolls

When you make an attack, your attack roll determines whether...

## Damage and Healing

### Hit Points

Hit points represent a combination of physical and mental durability...
```

## Running Ingestion

After placing your files, run:

```bash
npx tsx scripts/ingest-srd.ts
```

This will:

1. Parse all markdown files
2. Split them into chunks
3. Generate embeddings via OpenAI
4. Upload to Pinecone

## Notes

- Chunks are ~1000 characters with 100 char overlap
- Each chunk gets tagged based on content
- The script is idempotent (can be re-run safely)
