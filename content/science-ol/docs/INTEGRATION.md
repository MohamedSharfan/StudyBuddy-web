# Integration notes

- `data_ta/` holds the ten content files (UTF-8 JSON). Structure and IDs follow docs/SCHEMA.md and match English-medium Science.
- Image references are asset IDs. Look each one up in `assets/images/image_manifest.json`; `relative_path` is relative to the top folder of this archive.
- Navigation: Science → Pathway (Foundation/Standard) → Category → Grade → Chapter → Content.
- `answer_source` has one value not used in English medium: `official_scheme_translated_from_english`.
- See docs/QUALITY_REPORT.md for coverage and limitations.
