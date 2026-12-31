# Defects that came back

A defect goes in here the second time it shows up: what causes it, how to avoid it and the test that catches it.
Read it before planning a tool, and hand the lines that touch the job to whoever writes or reviews the code.

| Defect | Seen in | How to avoid it | The test that catches it |
|---|---|---|---|
| **The page promises what the code does not do.** "Keeps the wide colors" (not in Firefox), "within 0.05 s" (not at 8 kHz), "nothing is lost" (three ways to lose it), "links stay as they were" (two files with the same bookmark names). | `heic-to-jpg`, `trim-video`, `audio-cutter`, `vcf-to-csv`, `arrange-pdf-pages` | Write the sentence from the check that proves it, in every browser. A number comes from the file that is open, not from a typical one. | One test for each promise in the catalog text. |
| **Two values for one place, and one is dropped without a word.** Two job titles, two phone numbers that differ by an extension, two addresses. | `vcf-to-csv` (four times) | Reading somebody else's format, add to what is there and never assign over it. What does not fit goes to the notes. | A file with every field twice, and a check that each value of both is somewhere in the result. |
| **An answer that comes late lands on something newer**, or brings back what was let go: a slow file after a quick one, a password after "Leave this file out". | `instagram-unfollowers`, `arrange-pdf-pages` | Count the rounds in a ref and compare after every `await`, in the error branch too. | Drop a large file and then a small one before the first is ready. |
| **A file is turned down for the wrong reason.** "Close other tabs" for an old 3GP, "damaged" for a sound format that is only not supported. | `trim-video`, `audio-cutter` | Look at what is inside when the file is opened, and give each reason a sentence of its own. | One real file for each sentence. |
| **What is hidden travels in the file.** Text outside the page, a picture cropped by its page, words for screen readers. | `redact-pdf` (three ways) | Keep a part only when it shows all that it carries. In doubt, draw it again. | Look for the secret in the whole file, unpacked, with the page boxes widened. |
