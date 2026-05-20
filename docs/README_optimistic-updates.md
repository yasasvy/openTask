# Why I Chose Optimistic Updates for Drag-and-Drop Task Moves

One of the more important implementation decisions in this task board was how to handle drag-and-drop updates.

When a user drags a task from one column to another, there are two broad choices:

1. Wait for the server response before updating the UI.
2. Update the UI immediately, then confirm or roll back later.

I chose the second approach: optimistic updates.

## The Problem

Drag-and-drop is an interaction where latency is very visible. If a user drops a card into another column and the UI pauses for even a second before reflecting the move, the app feels broken or unresponsive.

That problem gets worse in a collaborative app because users are already dealing with state changing underneath them. If the interface also feels slow, trust drops quickly.

The project simulates API behavior with a 2-second delay and a small failure rate:

```ts
export function simulateApiResult() {
  return new Promise<boolean>((resolve) => {
    window.setTimeout(() => resolve(Math.random() < 0.1), 2000)
  })
}
```

That makes the tradeoff obvious. A 2-second delay is far too long to make users wait before they see the result of a drag.

## Why Optimistic Updates Fit This Use Case

Optimistic updates are a good fit when:

- the action is small and reversible
- the expected success rate is high
- the user benefits more from immediate feedback than from strict confirmation-first correctness

A task status move checks all three boxes.

Most moves succeed. The change is easy to reverse. And the user expects the drop to feel instant.

So instead of waiting for the API, the UI updates first and the network confirmation happens in the background.

## How the Flow Works

The key logic lives in `onDropTask` in `src/App.tsx`.

The sequence is:

1. Find the task being moved.
2. Generate a token for that specific in-flight request.
3. Mark the task as pending so the UI can show `Syncing...`.
4. Immediately update the task's `status` in state.
5. Record the optimistic change in undo history.
6. Start the simulated API request.
7. If the request succeeds, keep the optimistic state.
8. If it fails, remove the optimistic history entry and roll the task back.

That means the card visually moves immediately, which keeps the interaction fast.

## The Core Tradeoff

The obvious downside of optimistic UI is that you might briefly show a state that is not actually confirmed yet.

That is acceptable here because the app makes that temporary uncertainty visible:

- the card shows a `Syncing...` badge while the request is pending
- failures trigger a rollback and an error toast

So the system is not pretending certainty. It is saying: "we believe this will succeed, and we are showing it now, but we can still recover if it fails."

## Why the History Logic Matters

The complicated part is not just rolling the task back. It is keeping undo/redo history correct.

If the optimistic move is recorded in history and the API later fails, then that history entry is no longer valid. If it stayed in the undo stack, the user could undo or redo a move that the server had already rejected.

That is why the implementation stores the history entry id for the optimistic move and removes it on failure before applying the rollback.

Conceptually:

```ts
commitTaskChange(..., {
  onRecord: (entryId) => {
    historyTokenRef.current[taskId] = entryId
  },
})
```

Then on failure:

```ts
const historyId = historyTokenRef.current[taskId]
removeHistoryEntry(historyId)
```

This is an important decision because it protects the integrity of the undo stack. The rollback is not just a visual correction; it also repairs the app's model of what really happened.

## Why the Token Check Exists

Another subtle problem is request ordering.

Imagine a user moves the same task twice in quick succession:

1. Move task from `todo` to `in-progress`
2. Before the first request resolves, move it again from `in-progress` to `done`

Now two requests are in flight. If the first response arrives after the second move, it can overwrite newer state unless the app protects against stale responses.

That is what the token is for.

Each move generates a unique token and stores it by task id. When the async callback resolves, it checks whether its token is still the latest one for that task.

If not, it exits early.

That small guard prevents old responses from corrupting newer UI state.

## Why I Did Not Wait for the API First

A confirmation-first implementation would have been simpler conceptually:

- start request
- disable UI
- wait
- apply result only on success

But it would have produced a noticeably worse experience.

With a 2-second delay, every drag would feel sluggish. The user would drop a task and then wait for the interface to catch up with their own action.

That is the wrong interaction model for a board UI.

This kind of app benefits more from responsiveness with safe recovery than from confirmation-first strictness.

## Failure Handling Strategy

The failure path is intentionally explicit:

- remove the invalid optimistic history entry
- restore the original task status
- show an error toast
- clear the pending state

This makes the failure understandable instead of silent. The user sees both that something went wrong and that the app corrected itself.

## What This Decision Buys Us

Choosing optimistic updates gives the app:

- immediate visual feedback on drag-and-drop
- smoother interaction under network delay
- preserved undo/redo integrity
- protection against out-of-order async responses
- a clear recovery path when requests fail

In short, the UI behaves like a fast local app while still respecting asynchronous reality.

## Keyboard Shortcuts for Power Users

Another decision that shaped the app was adding keyboard shortcuts without letting them interfere with normal text input.

The shortcuts now support common high-frequency actions:

- `Ctrl/Cmd+K` focuses search
- `N` opens the create-task modal
- `Escape` closes the modal
- `Ctrl/Cmd+Enter` submits the modal
- `Ctrl/Cmd+Z` undoes the latest action
- `Ctrl/Cmd+Shift+Z` redoes the latest action
- `Ctrl/Cmd+Shift+L` toggles the theme

The tricky part was not the shortcuts themselves. It was deciding when not to fire them.

For example, global handlers should not hijack key presses while the user is typing in an input, textarea, or select. Undo is a good example: `Ctrl/Cmd+Z` should undo a task action when the user is interacting with the board, but it should not override text editing inside the modal form.

That is why the keydown handler checks the active target and exits early for form fields before processing most shortcuts.

This is a small piece of defensive design, but it matters. Power-user shortcuts should speed up experienced users without making the rest of the interface feel fragile.

There was also a discoverability tradeoff. Hidden shortcuts are useful only to people who already know them. To reduce that problem, the app surfaces shortcut hints in the toolbar and adds tooltips to the relevant controls.

That turned the shortcut system from an invisible implementation detail into an actual usability feature.

## Accessibility Considerations

A second design decision was making sure the app did not rely entirely on mouse-first interaction patterns.

Drag-and-drop interfaces often become inaccessible because they assume every user will interact through a pointer. This board tries to avoid that trap in a few ways.

First, important actions are not locked behind drag-and-drop. Users can still create tasks, edit tasks, undo changes, redo changes, and navigate core controls without needing to drag anything.

Second, the app includes visible and announced feedback:

- toast messages are rendered inside a region with `aria-live="polite"`, so screen readers are informed about updates without aggressive interruption
- the modal is marked with `role="dialog"` and `aria-modal="true"`, which gives assistive technology the right context for the edit/create form
- shortcut hints are visible in the UI instead of being hidden knowledge

Third, touch interaction needed its own decision. Double-click edit worked on desktop, but that interaction is poor on mobile. To make editing available on touch devices without taking away drag-and-drop, a long-press gesture was added for mobile cards. The implementation cancels long-press if the finger moves, so dragging still wins when the user intends to move the card instead of edit it.

Finally, responsive layout and virtualization needed to work together. On mobile, cards became taller because task metadata stacked vertically. That created overlap until the virtual row height was updated to match the mobile layout. This was partly a rendering concern, but it was also an accessibility concern: overlapping content is effectively unreadable content.

The broader lesson is that accessibility is not one feature. It is a series of small engineering decisions that keep interactions perceivable, reachable, and understandable across input modes.

## The Main Lesson

The hard part of optimistic UI is not the optimistic render itself. That part is easy.

The hard part is everything around it:

- cleaning up history correctly
- preventing stale async responses from winning
- surfacing pending state to the user
- making rollback behavior predictable
- making power-user shortcuts fast but safe
- making interaction patterns discoverable and accessible across devices

That is why this decision was worth documenting. The value did not come from one `setState` call. It came from designing the surrounding safeguards so the optimistic path stays trustworthy.
