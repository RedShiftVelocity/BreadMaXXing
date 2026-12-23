# BreadMaXXing UI Rules (Manish, Dec 2026)

Read this before touching UI. Do not make Manish repeat these.

## Display vs edit
1. **No forms for display.** Values render as labels (label + value rows).
2. Editing happens on demand: a small edit (pencil) icon next to the label
   opens a **modal dialog form**, or turns the label into an editable widget.
3. Vision stays stable/read-only with a small Edit icon. Nobody edits vision
   all the time.

## Creation
4. **All creation lives under the + button** (top of goal page, next to title):
   dropdown → Add Subgoal / Add Task / Add Metric / Add Check-in → modal dialog.
5. No inline add forms anywhere. No section whose only job is a form
   (no "Linked goals" section, no check-in form card, no log-a-value form).
6. Page stays clean: sections show content, not controls.

## Actions
7. Entity actions live in an **Actions dropdown**: Edit, Favorite,
   Mark Done, Delete.
8. **Confirmation dialog for every action except Favorite.**
9. Linking is contextual: link button at top-left of each entity
   (goal, metric, subgoal). Click entity → link it. No linking section.

## Components
10. Use **shadcn/ui pre-built styled components** so widget formatting comes
    from the toolkit, not hand-rolled CSS. (@ui-sdk is headless only.)
11. Linear style (DESIGN.md in repo): near-black canvas #010102, surface
    ladder #0f1011/#141516, hairline borders, lavender #5e6ad2 accent only,
    dense rows, Geist/Inter, Lucide icons.
12. Plain legible words. No space/constellation language.
13. Labels carry no redundant words: badge reads "Medium", not
    "Medium importance". Medium is implied — hide it where it is noise.
14. Unit is a dropdown: "None" first and default, then common units
    (%, kg, lb, hours, minutes, km, miles, steps, $, pages).
15. Importance Low/Medium/High on all entities, default Medium.
16. Formatting audit means every view, every form, second visual pass.
    Fix all views a defect touches, not only the screenshot.

## Model rules that shape UI
17. A **metric has no goal/target of its own**. When you attach a metric to a
    goal/subgoal/task, you provide the number there. Completion = metric
    reaches the number set on the attachment/goal.
18. Metrics are first-class entities under a goal, like subgoals and tasks.
    A metric is not a child of a subgoal. A subgoal carries objective
    numbers for metrics attached to it; the metric lives under the goal.
19. No subgoal of subgoal in UI.
20. Goals have color and "Applies for years" (multi-year + Perpetual).

## Workflow
21. Build and run locally first (Vercel free quota), push branch, test
    preview, merge, repeat in smaller parts. One major feature per cycle.

22. No "(primary)" / "(secondary)" labels on metrics. Name only.
23. From a subgoal, back navigation goes to its parent top-level goal,
    not to the list of all goals.
24. Settings/metadata blocks are extremely compact: one wrapped line of
    small label:value items, not a tall card of fields.
25. On the Goals page, all metrics show at the top as small charts.
    No Actions button there, and no Actions button on a metric card:
    click a metric to open it, and only inside the opened metric can
    you do anything with it (log value, importance, delete).
23. Compact padding. Cards ~14px, empty states one tight line.
    No big empty boxes (Manish, 22 Dec 2026 screenshot).
24. URLs: /manish is top level, /manish/goals list,
    /manish/goals/<id> goal, /manish/goals/<id>/subgoals/<subId> subgoal.
    Back from subgoal goes to its parent goal, never all goals.
