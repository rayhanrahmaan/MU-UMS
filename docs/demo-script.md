# Demo script, 3 minutes

## Before you start

1. Run `npm run seed`, then `npm run seed:passwords`. The second one makes sure that the logins below have the passwords
   from `server/.env`. Restart the app after it. Open the app through its https address, so the phone can scan.
2. Open three browser windows and sign in: `t-1001` (teacher), `admin`, and `232-115-003` (student). Use a different
   browser or profile for each one, because windows of one profile share a login.
3. On the phone, sign in as `232-115-001`.
4. As `admin`, open **Class routine**, choose **Summer 2027** and the draft. It has 6 Batch-Sections and 60 classes to place. When a
   plan is in it already, run the generator again. It may move every class that is not locked.
5. As `admin`, open **Transcripts** and check that a valid transcript exists. Copy its public link and download its PDF.
6. On a free host, open the app two minutes early, so it is awake.

## 0:00 to 0:50, QR attendance

| Do | Say |
| --- | --- |
| Teacher: click **Start Live QR Attendance** and start the class for CSE-311 A | "The teacher starts attendance with one click." |
| Show the code for one change | "The code is signed and changes every 10 seconds. A photo sent to a friend is useless." |
| Scan with the phone | "The name appears at once. One phone can mark one student only." |
| Click **Close attendance** | "Everybody else is now absent, and the teacher can still correct it." |

## 0:50 to 1:40, auto routine

| Do | Say |
| --- | --- |
| Admin: click **Generate routine** and start | "Six Batch-Sections, 60 classes. First it checks for impossible inputs." |
| Let the classes appear | "It places the hardest class first, goes back when it is stuck and then removes gaps. The app stays usable." |
| Point at the score and the open classes | "No teacher, room or Batch-Section has two classes at once. A class without a place has a reason." |
| Click **Use this plan** | "It is still a draft. Students see it only after I publish." |

## 1:40 to 2:20, transcript check

| Do | Say |
| --- | --- |
| Open the public link in a private window | "Anybody can check a transcript, without an account." |
| Drop the PDF on the page | "The browser compares the file with the original. Nothing is uploaded." |
| Drop any other PDF | "A different or changed file is found at once." |

## 2:20 to 3:00, CGPA planner

| Do | Say |
| --- | --- |
| Student: open **CGPA planner** and move two sliders | "The projected CGPA changes at once, with the same rules as the real results." |
| Type a target CGPA | "It shows the average I need. When a target is impossible, it shows the highest one I can reach." |

End with: "This is a student project, not an official service of the university."

## When something goes wrong

- **The phone cannot scan:** type the attendance by hand on the class page, and show that the names still appear live.
- **The class is already closed for this period:** choose another period in the form.
- **The internet is slow:** begin with the generator. It needs only the server.
