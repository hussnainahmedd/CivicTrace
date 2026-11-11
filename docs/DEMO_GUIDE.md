# CivicTrace — Demo Guide (Semester Evaluation)

> How to demonstrate CivicTrace to a teacher or examiner. Written for the finished product — adapt the steps to whatever is built by demo day.

## The story (2 minutes)

"Islamabad has no single place where a citizen can report a broken road, see who owns the problem, and check whether it was really fixed. CivicTrace is that place. I will show you the full journey — a citizen reports a pothole, the AI reads the photo and routes it to Roads & Infrastructure, the department fixes it, and the citizen verifies the fix."

## Demo script

### 1. Citizen reports (the hook)
- Open the public home page. Show the real Islamabad map with live complaint markers.
- Log in as a citizen. Click **Report a complaint**.
- Pick a location on the map, upload a pothole photo, write one line of description.
- Submit. Point out the AI result: "Road damage detected — pothole, 92% confidence — routed to Roads & Infrastructure."
- Say clearly: the AI is a prediction, and the model was tested on local Islamabad photos (show the evaluation page).

### 2. Department acts
- Log in as a department officer. Open the department dashboard.
- Show the new complaint in the queue. Assign it to an officer, change status to In Progress.
- Upload a repair photo and mark it Resolved. Show the before-and-after photos side by side.

### 3. Citizen verifies
- Back as the citizen: the complaint now shows Resolved with the repair photo.
- Click **Verify fix**. The status becomes Verified. Mention: if the fix were fake, the citizen could reopen it.

### 4. Admin overview
- Log in as admin. Show the analytics dashboard: complaints by category, department workload, average resolution time, sector heatmap.
- Say which numbers come from real records and which demo data is labelled simulated.

## What to say about honesty

- "The departments listed are our proposed platform departments, not official government names."
- "Demo complaints are labelled simulated — they are never presented as real government records."
- "The AI gives predictions with confidence scores, not guarantees."

## If something goes wrong live

- Have screenshots / a short recorded video of the full journey as backup.
- Never fake a result on stage — say what failed and show the backup.
