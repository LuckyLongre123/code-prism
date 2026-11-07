# Quick Task 34: Custom Image Cursor Canvas Auto-Resize & Fallback Syntax

## Goal

Fix custom image cursor upload so that PNG, JPG, and SVG images are natively supported by browsers by auto-scaling them via an HTML Canvas to 32x32px and formatting the CSS cursor rule strictly as `url(data:image/png;base64,...), auto`.

## Key Implementations

1. **Auto-Resize via HTML Canvas (`src/app/settings/page.tsx`)**:
   - In `handleFileUpload`, load uploaded image into an `Image` object.
   - Scale down to 32x32 onto an off-screen `<canvas>`.
   - Export crisp, lightweight 32x32 PNG data URI (`canvas.toDataURL('image/png')`).
   - Prevents browser cursor rejection (browsers reject > 128x128px cursors).

2. **CSS Cursor Syntax Fix (`src/lib/store/settings-store.ts`, `src/components/ui/CustomCursorEngine.tsx`)**:
   - Updated `getCursorCssValue` for `custom` to format strictly as:
     `url(data:image/png;base64,...), auto` with the mandatory `, auto` fallback keyword.
   - Applied dynamically to root CSS variables (`--cursor-default`, `--cursor-pointer`) and directly to `document.body.style.cursor`.

3. **Format Validation & UI Copy**:
   - File input accepts: `accept="image/png, image/jpeg, image/svg+xml"`.
   - Validates file type and 100KB size limit.
   - Direct and friendly UI copy: "Upload custom image", "Image resized for cursor support (32x32)".

4. **Testing & Verification**:
   - `bun test` passes (66/66 tests across 13 files).
   - `bun x tsc --noEmit` passes with 0 errors.
   - `bun run build` succeeds with 0 errors across all 12 routes.
