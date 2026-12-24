# Connected workflow: shoot order to delivery

## Intent
A studio owner should be able to answer, for every booking: what is the next step, who is doing it, when is it due, and is it late. Today `Order.status` and `WorkflowStatus.currentStage` drift apart, no step has an owner or date, and the Tasks page is a placeholder.

Rules the studio works by:
1. Every booking has one owner, one next step and one due date.
2. No memory card is formatted until two copies of the photos exist.
3. No final delivery until the balance is paid.

## This change (parts 1 and 2)
- One source of truth: moving the workflow updates the booking status, and changing the booking status updates the workflow. Existing mismatches are repaired at startup by keeping whichever side is further along.
- Customer actions move the booking: creating a selection link (with previews uploaded) and submitting a selection. Re-opening a selection moves it back if editing has not started.
- Each stage has a task, a default due date and a default owner. Both can be changed per booking. Defaults are computed on read, so existing bookings need no data migration.
- Bookings without an album skip album design and printing.
- Moving back is allowed for managers and needs a reason.
- Checks: two copies confirmed before "Photos Copied"; balance cleared before "Delivered" (the owner may override with a reason); an enquiry must be confirmed first, with an advance recorded (same override).
- Tasks page: late, today, upcoming. Managers see the whole studio, staff see their own. Money is shown only to finance roles.

| Stage reached | Next task | Due | Default owner |
|---|---|---|---|
| (enquiry) | Confirm booking and collect advance | 7 days after enquiry | Studio admin |
| Booking Confirmed | Do the shoot | Event date | First photographer |
| Shoot Completed | Copy photos to two places | Same day | First photographer |
| Photos Copied | Sort photos and upload previews | 3 days | Editor |
| Uploaded for Selection | Customer to select photos | 10 days | Studio admin |
| Client Selected Photos | Send selected photos for editing | 1 day | Editor |
| Sent for Editing | Edit photos and check quality | 10 days | Editor |
| Editing Completed | Start album design / collect balance and deliver | 1 day / 2 days | Studio admin |
| Album Designing | Design album and get customer approval | 7 days | Studio admin |
| Printing | Print, check, collect balance and deliver | 12 days | Studio admin |

Expected payments: 30% at booking, 70% after the shoot, 100% before delivery. The first two only warn.

## Approaches considered
- **Drive everything from the existing workflow stage (chosen).** Smallest change, keeps history and current screens.
- Separate task table: more flexible, but a third place for the state to drift.
- Drop `Order.status` and derive it: cleanest, but dashboards, filters and reports all query it.

## Not in this change
Automatic customer reminders (part 3), album approval and final delivery link (part 4), and per-studio settings for day counts and payment percentages.
