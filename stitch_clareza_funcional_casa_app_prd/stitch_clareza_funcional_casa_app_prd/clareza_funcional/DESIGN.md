# Design System Specification

## 1. Creative North Star: "The Modern Estate"
This design system moves away from the clinical, "app-like" feel of generic property platforms. Instead, it adopts the persona of a **High-End Digital Editorial**. We treat the screen not as a grid of buttons, but as a series of curated, tactile surfaces. The experience should feel like flipping through a premium architectural monograph: spacious, authoritative, and deeply intentional.

By combining the structural rhythm of 'Satoshi' with the expressive, high-contrast personality of 'Fraunces', we create a "Modern Estate" aesthetic—where heritage meets contemporary functionality.

---

## 2. Color & Tonal Depth
Our palette is rooted in organic, earth-toned sophistication. We avoid the "digital blue" default in favor of Sage Greens and Terracotta accents that evoke a sense of home and permanence.

### The "No-Line" Rule
**Explicit Instruction:** Designers are prohibited from using 1px solid borders to define sections or containers. Content must be separated by:
1.  **Background Color Shifts:** Placing a `surface-container-low` card against a `surface` background.
2.  **Generous Negative Space:** Using the Spacing Scale to create "breathing rooms" that naturally group related content.
3.  **Tonal Transitions:** Subtle shifts in hue to denote hierarchy.

### Surface Hierarchy & Nesting
Treat the UI as physical layers of fine paper.
*   **Lowest Tier (`#ffffff`):** Reserved for the primary interactive cards or floating elements.
*   **Background Tier (`#ecfef1`):** The canvas for the entire application.
*   **Container Tiers:** Use `surface-container` (`#e0f2e6`) to group secondary information. 

### Glass & Gradient Signature
To move beyond "flat" design, use **Glassmorphism** for floating navigation bars or modal overlays:
*   **Effect:** `surface` color at 70% opacity + 12px Backdrop Blur.
*   **CTAs:** For primary actions, apply a subtle linear gradient from `primary` (`#37654a`) to `primary-container` (`#4f7e61`) at a 135° angle to add "soul" and depth.

---

## 3. Typography: Editorial Authority
The interplay between Serif and Sans-Serif is the backbone of the "Clareza Funcional" philosophy.

*   **Display & Headlines (Fraunces):** Used for property titles, hero sections, and welcome states. The soft curves of this serif evoke luxury and comfort.
    *   *Scale Example:* `display-lg` (3.5rem) for main landing titles.
*   **Body & Labels (Satoshi/Manrope):** Used for all functional data. It is highly legible, modern, and provides the "functional" anchor to the "expressive" serif headings.
    *   *Scale Example:* `body-md` (0.875rem) for property descriptions.

**Localization (PT-PT):** All typography must support Portuguese character sets (e.g., *Habitação*, *Preço*).
*   **Currency:** 2.500,00 € (Space between value and symbol).
*   **Dates:** 24/05/2024.

---

## 4. Elevation & Depth
We reject the heavy drop-shadows of the early 2010s. Depth is achieved through **Tonal Layering**.

*   **The Layering Principle:** Place a `surface-container-lowest` card on a `surface-container-low` section. This 2-point difference in hex value creates a soft, natural lift that mimics ambient indoor lighting.
*   **Ambient Shadows:** For "floating" elements (e.g., a "Reserve Now" mobile bar), use a highly diffused shadow: `0 8px 32px rgba(28, 43, 35, 0.06)`. The tint is derived from our `on-surface` color to ensure it feels like a natural shadow, not a grey stain.
*   **The "Ghost Border" Fallback:** If a border is required for accessibility in input fields, use `outline-variant` at **20% opacity**. 100% opaque borders are strictly forbidden.

---

## 5. Components

### Cards & Lists
*   **Rule:** Forbid the use of divider lines (`<hr>`). 
*   **Execution:** Separate list items using 12px or 16px of vertical white space. Use a `surface-variant` background on hover to indicate interactivity.

### Buttons
*   **Primary:** Gradient of Sage Green. Border-radius `8px`. No border.
*   **Secondary:** `surface-container-high` background with `primary` text.
*   **Tertiary:** Ghost style. No background, no border. Underline on hover only.

### Input Fields
*   **Default State:** `surface-container-lowest` background. 
*   **Focus State:** A 2px "Ghost Border" of `primary` at 40% opacity. 
*   **Label:** Always `label-md` in `on-surface-variant` (`#414942`).

### Chips (Filters/Amenities)
*   **Style:** Pill-shaped (`full` roundedness). 
*   **Active:** `tertiary-container` background with `on-tertiary-container` text. This brings in the Terracotta accent for high-priority user selections.

---

## 6. Do's and Don'ts

### Do
*   **Use Asymmetry:** Place a large `headline-lg` off-center to create a sense of editorial layout.
*   **Embrace Space:** If a section feels crowded, double the padding. High-end design requires room to breathe.
*   **Contextual Imagery:** Use high-quality architectural photography with warm, natural lighting to complement the Sage and Terracotta palette.

### Don't
*   **No High-Contrast Borders:** Never use #000000 or high-opacity outlines to separate elements.
*   **No Pure Greys:** Always use our Slate Green (`#1C2B23`) for text and shadows to maintain the organic warmth of the system.
*   **No Standard Grids:** Avoid the "3-column card" look everywhere. Mix 1-column featured properties with 2-column secondary listings to break visual monotony.