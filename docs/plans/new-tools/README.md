# New tools

108 tools worth building, best first. The owner asked for about a hundred on 2026-12-24: "it only has 4, 5,
that is ridiculous, there are some 100 useful ones". They go out in waves of up to ten, one a week.

## Waves

| Wave | Tools | State |
|---|---|---|
| 1 | The first 8 of the table: two for data exports, two for PDF, two for photos, one for video and the QR code | **Out** since 2026-12-24 |
| 2 | Ten chosen on 2026-12-24: `heic-to-jpg`, `passport-photo`, `trim-video`, `audio-cutter`, `redact-pdf`, `arrange-pdf-pages`, `photo-to-scan`, `vcf-to-csv`, `spotify-history`, `email-file-viewer` | **Out** since 2026-12-31, in five pull requests that can each be taken back alone |

**Who starts a wave.** Until 2026-12-24 each wave waited for the owner to look at the last. That day he asked for
the rest to go out by itself, a wave a week ("let's take it slowly, make a schedule that does it alone"). Six done
well are worth more than ten done in a hurry: what does not come out well goes back to the table.

**What stops a wave.** Another site of the owner left Google after it published 52 pages in 4 days. So before
each wave the index is read (`sitestats inspect` on every page of the sitemap), and nothing new goes out when
less than half of the pages published 14 days ago or more are indexed, when 3 or more old pages that were in the index
left it, or when the numbers cannot be read. Impressions stop a wave only when the period before had 200 or more and
they fell by over 40%. A week that stops goes to making the pages that exist better, and it does not add up: the
next wave is still ten.

| Read on | Old pages in the index | Wave pages in the index | Clicks, impressions in 14 days | Outcome |
|---|---|---|---|---|
| 2026-12-24 | 16 of 20 | none yet | 0, 8 | Starting point |
| 2026-12-31 | 16 of 20 | 0 of 8, a week old | 0, 12 (the 14 days before: 28) | Wave 2 goes out |

The four old pages that are out: `pdf-ocr`, `searchable-pdf`, `why-youtube-watch-counts-differ` and
`youtube-watch-history-json-format`. Of wave 1, Google has found four (`compress-video`, `instagram-unfollowers`,
`sign-pdf`, `unlock-pdf`) and still holds the old `noindex` copy of `qr-code-generator`, from October.

## What a tool needs to get in

- One job of its own. A size or a format of a tool that exists is not a new tool: "compress to 100 KB" belongs
  inside the image compressor, not on a page of its own.
- It runs whole in the browser: no upload, no account, no key, no paid service. All 108 do.
- Google does not answer it on the results page. That took out unit, percentage and time zone conversion,
  word counts, timers, the metronome, the tuner and the color picker.
- It is different from its neighbors. Three of the five tools the site had read text out of something, and Google
  asks for pages that are alike to be joined. Wave 1 has two PDF tools at most and none that reads text.
- What people find today is worse. When the first results already work in the browser and nothing was wrong
  with them, the tool is out, even with a lot of people looking for it.

## How the list was made

132 ideas, one web search each on 2026-12-24, looking at the first three results that were tools. The column
"what is wrong today" comes from what those results say in the search, and most pages were not opened, so check
a claim before repeating it on the site. The order is a judgement about four things: how many people need it,
how bad the results are, how well it fits a site about files that stay on the device, and the work. **No search
volume was measured.**

Effort: **P** is a day or less, **M** is a few days, **G** needs a model, a layout engine or a lot of testing with
real files.

## The list

| # | Tool | What it does | Who looks for it, and the words | What is wrong today | Effort | Reuses |
|---|---|---|---|---|---|---|
| 1 | **Who doesn't follow you back on Instagram**<br>`instagram-unfollowers` | Reads the export Instagram gives you. Lists who does not follow back, who you do not follow back, and who left since an older export. | Anyone with an account: “who doesn't follow me back instagram without login” | Theunfollower uploads your data; some rivals ask for your password; mostly iPhone apps. | P | zip reader, DropZone |
| 2 | **Sign PDF**<br>`sign-pdf` | Draw, type or photograph a signature, put it on any page with a date, save the PDF. | People sent a contract or a form: “sign pdf online free” | Adobe.com uploads the file and needs an account; requesting signatures needs a 7-day Pro trial. | M | pdf.js, pdf-lib, box editor |
| 3 | **Compress video to a size**<br>`compress-video` | You say 10 MB, it comes back under 10 MB. | Discord, WhatsApp and email senders: “compress video to 10mb for discord” | Flixier, veed and kapwing are upload-based; kapwing and descript still target 8MB. | M | mediabunny |
| 4 | **Remove photo metadata**<br>`remove-photo-metadata` | Takes the place, the camera and the date out of many photos at once, without touching the picture. | Sellers, parents, journalists: “remove metadata from photo online” | Cloudinary and ezgif upload; proton limits 10 files of 10MB. | P | exifr, EXIF reader |
| 5 | **WhatsApp chat viewer and PDF**<br>`whatsapp-chat-viewer` | Opens an exported chat as a conversation, with photos, search and dates. Prints it to PDF. | People keeping a chat or taking one to court: “whatsapp chat export to pdf” | Apps and extensions read private messages; WAExportPro free stops at 100 messages; flaviocopes app costs $20. | M | zip reader, print |
| 6 | **Unlock PDF**<br>`unlock-pdf` | Takes the password off PDFs you can open, many at once. | People who get bank statements and payslips: “remove password from pdf” | Adobe.com results push paid Acrobat Pro; ionos.com points to PDF24 Creator, desktop software. | P | qpdf |
| 7 | **Blur part of a photo**<br>`blur-photo` | Blur, pixelate or black out faces, plates and names. | Sellers, teachers, people posting screenshots: “blur part of a photo online” | Fotor, capcut and others upload the photo. | M | box editor |
| 8 | **QR code that never expires**<br>`qr-code-generator` | Links, Wi-Fi and contacts in a code that points straight at them. Colors, a logo, print size. | Shops, restaurants, events: “free qr code generator that never expires no sign up” | Adobe.com asks for an account to download; qrstuff codes that can be edited stop after 7 days without one. | P | the unlisted `qr-code-generator` page, made again |
| 9 | **Redact PDF**<br>`redact-pdf` | Black boxes that delete what is under them, not only cover it. | Anyone sending a document with an ID or account number: “redact pdf free” | Nothing bad found in the results. | M | pdf.js, pdf-lib, box editor |
| 10 | **Contacts (VCF) to Excel**<br>`vcf-to-csv` | Opens a phone's contacts file as a table, merges duplicates, saves CSV. | People changing phones or CRMs: “convert vcf contacts to excel” | Macro, add-on or desktop software; no web tool surfaced. | P | csv.ts |
| 11 | **Arrange PDF pages**<br>`arrange-pdf-pages` | Delete, reorder, rotate and join pages by looking at them. | Office and school: “rearrange pdf pages online” | Adobe.com uploads the file; limit of 100MB and 500 to 1,500 pages. | M | pdf.js, pdf-lib. Would replace three unlisted pages |
| 12 | **Open HEIC photos**<br>`heic-to-jpg` | Turns iPhone photos into JPG, many at once. | Windows users who got iPhone photos: “heic to jpg” | Upload the photos; ezgif keeps them 1 hour; wix requires account to download. | M | libheif (LGPL) |
| 13 | **Passport photo**<br>`passport-photo` | Crops to the size of a country's document, with a guide for the head, and a sheet to print. | Travelers: “passport photo maker online free” | Cutout.pro needs credits for high resolution without watermark; notegpt.io allows 2 free images daily. | M | image-crop |
| 14 | **Spotify history**<br>`spotify-history` | Your listening for every year, from Spotify's own export. | Wrapped fans, all year: “spotify extended streaming history viewer” | Upload-based stats.fm was the only tool named; rest are help threads and articles. | M | TubeTrace's posters and readers |
| 15 | **Open MSG, EML and winmail.dat**<br>`email-file-viewer` | Shows a saved email and its attachments without Outlook. | Mac and phone users: “open msg file online” | Uploading sends private email to a site; Outlook web needs a Microsoft account. | M | postal-mime, msgreader |
| 16 | **Photo to scan**<br>`photo-to-scan` | Straightens a photo of paper and cleans the background, then saves a PDF. | Students, people without a scanner: “turn photo of document into scan online” | Docuseal uploads the file; adobe scan is a mobile app. | M | canvas, pdf-lib |
| 17 | **Trim video**<br>`trim-video` | Cuts the start and the end without encoding again. | Everyone with a phone: “trim video online free no watermark” | Kapwing and wevideo free plans add a watermark; ezgif uploads. | M | mediabunny |
| 18 | **Open an MBOX file**<br>`mbox-viewer` | Reads the Gmail file from Takeout, with search. | People leaving Gmail: “open mbox file online” | Mostly browser extensions or desktop software to install. | M | Takeout guides, postal-mime |
| 19 | **Signature with no background**<br>`transparent-signature` | A photo of a signature on paper becomes a clean PNG. | People signing in Word: “make signature transparent background” | Upload a picture of your signature to an AI background remover. | P | the signature code of sign-pdf |
| 20 | **Address labels from a spreadsheet**<br>`label-sheet` | Names and addresses in, a sheet for Avery labels out. | Small shops, weddings: “print address labels from excel avery 5160” | Mostly Word mail merge (desktop software); add-on or Avery's online app otherwise. | M | csv.ts, pdf-lib |
| 21 | **Fix Google Photos dates**<br>`google-photos-dates` | Writes the dates from Takeout's JSON files back into the photos. | People leaving Google Photos: “google photos takeout fix dates json metadata” | Command line scripts or desktop apps, some paid; no web tool surfaced. | G | zip reader, EXIF writer |
| 22 | **PDF table to spreadsheet**<br>`pdf-table-to-excel` | Finds the columns of a table and hands back CSV or XLSX. | Accountants, students: “extract table from pdf to excel” | Mostly browser extensions, add-ons or desktop software; adobe.com uploads. | G | pdf.js text positions |
| 23 | **Bank statement to CSV**<br>`bank-statement-to-csv` | The same, tuned for dates, amounts and balances. | Bookkeepers: “convert bank statement pdf to csv” | Upload financial statements; smallpdf converts to XLSX first, not CSV. | G | pdf-table-to-excel |
| 24 | **Open RAR, 7z and ZIP**<br>`open-archive` | Lists what is inside and saves one file or all. | Chromebook and phone users: “open rar 7z file online” | Zamzar and convertio conversion uploads the archive. | M | libarchive (WebAssembly) |
| 25 | **Cut audio**<br>`audio-cutter` | Cuts an MP3 on the waveform without encoding again. | Ringtones, interviews: “mp3 cutter online” | Upload-based; clideo keeps files two hours and shows many ads; media.io caps free at 512MB. | M | mediabunny |
| 26 | **Markdown to Word**<br>`markdown-to-docx` | Pastes what a chatbot wrote and saves a clean .docx. | Office workers, students: “convert chatgpt markdown to word” | Mostly browser extensions to install. | M | marked, docx |
| 27 | **Fill in a PDF form**<br>`fill-pdf-form` | Types into the fields, or anywhere on a form with none. | Anyone with paperwork: “fill pdf form online free” | Smallpdf free accounts have usage limits and files are stored for an hour; adobe.com uploads the file. | M | sign-pdf |
| 28 | **Print a poster on many sheets**<br>`poster-print` | Splits a picture into A4 or Letter pages with marks to join them. | Teachers, parties: “print large image on multiple pages” | Mostly desktop software such as Acrobat Reader or Paint; no online tool surfaced. | M | pdf-lib |
| 29 | **Join screenshots**<br>`join-screenshots` | Stacks screenshots into one long picture and removes the overlap. | People keeping a conversation: “combine screenshots into one long image” | Only iPhone and iPad apps surfaced; no web tool. | M | canvas |
| 30 | **Put a password on a PDF**<br>`protect-pdf` | AES-256, with the password never leaving the tab. | People emailing documents: “password protect pdf free” | Adobe.com uploads; removing the password needs Pro; foxit.com uploads, 15MB limit. | P | qpdf |
| 31 | **Split a large CSV**<br>`split-csv` | Pieces of so many rows, each with the header. | People over Excel's row limit: “split large csv into multiple files” | Only command line tools and scripts surfaced. | P | csv.ts |
| 32 | **Join CSV files**<br>`merge-csv` | Lines up the columns by name, even when the order differs. | Monthly reports: “combine multiple csv files into one” | Only Excel Power Query, command line and code surfaced. | P | csv.ts |
| 33 | **Google Timeline viewer**<br>`google-timeline-viewer` | Trips, places and distances from the file the phone exports. | People after Google moved Timeline to the phone: “google timeline json viewer” | Github viewers need a Google Maps API key or local web server. | M | TubeTrace's readers |
| 34 | **Apple Health export to CSV**<br>`apple-health-export` | Reads an export of several GB a piece at a time. | Runners, patients: “apple health export xml to csv” | Command line or apps; Health Export CSV costs $2.99 with in-app purchases. | M | zip reader |
| 35 | **Netflix history**<br>`netflix-history` | What you watched and when, from Netflix's own CSV. | Netflix users: “netflix viewing history csv stats” | Only browser extension, bookmarklet and code; README says Netflix blocked its API. | P | TubeTrace's posters |
| 36 | **Screen recorder**<br>`screen-recorder` | Records the screen and the microphone, no watermark. | Support, teachers: “screen recorder online no watermark” | Nothing bad found in the results. | P | MediaRecorder |
| 37 | **Invoice**<br>`invoice-maker` | Fills in, adds up and saves a PDF. Remembers your details on the device. | Freelancers: “free invoice generator no sign up” | Docusign needs an account to download or send. | M | pdf-lib |
| 38 | **Compare two spreadsheets**<br>`compare-spreadsheets` | Shows rows added, removed and changed between two files. | Finance, stock: “compare two excel files online” | Upload both files; Microsoft Spreadsheet Compare needs enterprise Excel. | M | csv.ts, SheetJS |
| 39 | **OFX and QFX to CSV**<br>`ofx-to-csv` | Turns the file a bank exports into a spreadsheet. | Bookkeepers: “convert ofx qfx to csv” | Apify charges $0.03 per statement and uploads bank data; rest scripts or Windows software. | P | csv.ts |
| 40 | **Spreadsheet to calendar**<br>`csv-to-ics` | Rows become events for Google, Apple or Outlook. | Teams, schools: “create ics file from excel” | Desktop software or command line; no web tool surfaced. | P | csv.ts |
| 41 | **Picture to SVG**<br>`image-to-svg` | Traces a logo into shapes. | Makers with a cutting machine: “convert png to svg free” | Upload; zamzar caps 1MB, quillbot 5MB, adobe 40MB; wix needs paid account. | M | a tracer (MIT) |
| 42 | **Audio from a video**<br>`extract-audio` | Takes the sound out as M4A, MP3 or WAV. | Lectures, interviews: “extract audio from video online” | Most upload the video; mubert limit 500MB. | P | mediabunny |
| 43 | **Video to GIF**<br>`video-to-gif` | Picks a piece, a size and saves a GIF. | Support, forums: “video to gif converter” | Upload the video; ezgif caps 200MB, keeps files 1 hour. | M | mediabunny, gifenc |
| 44 | **Join videos**<br>`join-videos` | Puts clips one after the other. | Phone clips: “merge videos online free no watermark” | Upload the videos; clideo free exports are watermarked. | M | mediabunny |
| 45 | **Remove the background**<br>`remove-background` | Cuts a person or a product out. | Sellers: “remove background from image free no signup” | Img2go allows 2 uses a day; cutout.pro may not give a free download. | G | a model of 40 MB or more |
| 46 | **Rename photos by date taken**<br>`rename-photos-by-date` | IMG_2041.jpg becomes 2026-08-14 18.42.jpg. | People sorting old photos: “rename photos by date taken” | Only desktop software, command line and scripts surfaced. | P | exifr, fflate |
| 47 | **Find duplicate photos**<br>`duplicate-photos` | Compares the pictures, not the names. | Full disks: “find duplicate photos online” | No web tool for your own library surfaced; mostly desktop software. | M | canvas |
| 48 | **Fix subtitles**<br>`fix-subtitles` | Shifts the timing, changes SRT to VTT, fixes broken accents. | Film watchers: “shift srt subtitle timing online” | Happyscribe uploads the file and takes a few minutes. | P | none |
| 49 | **Word search maker**<br>`word-search-maker` | Your words, a grid, an answer sheet, PDF. | Teachers: “word search maker printable free” | Canva needs sign-up for most features. | M | pdf-lib |
| 50 | **Cross stitch pattern**<br>`cross-stitch-pattern` | A photo becomes a chart with thread colors. | Crafters: “convert photo to cross stitch pattern free” | Magichour allows 3 uses a day; many results are iOS apps. | M | canvas, pdf-lib |
| 51 | **Open RAW photos**<br>`raw-photo-viewer` | Shows the preview inside CR2, NEF and ARW files and saves it as JPG. | People sent files from a camera: “open cr2 nef raw file online” | Workspace one is an add-on to install; converters like cloudconvert upload the file. | M | TIFF reader |
| 52 | **Open a Word file**<br>`docx-viewer` | Shows a .docx without Word. | People on a borrowed computer: “open docx without word online” | Upload the document; Word online needs a Microsoft account. | M | docx-preview |
| 53 | **Word to Markdown**<br>`docx-to-markdown` | Clean text for a wiki or a chatbot. | Writers: “convert word to markdown” | Mostly command line, libraries or an extension. | P | mammoth |
| 54 | **Open a spreadsheet**<br>`excel-viewer` | Shows an .xlsx, with search and CSV. | People without Excel: “open xlsx file online without excel” | Upload the spreadsheet; Google Sheets and Excel Online need an account. | M | SheetJS |
| 55 | **Open a huge text file**<br>`big-text-viewer` | Reads a log of several GB without loading it whole. | Support, developers: “open very large text file online” | Upload the file; mostly desktop software; rowzero needs delimited data. | M | File.slice |
| 56 | **Audio to text**<br>`transcribe-audio` | Writes out a recording on the device. | Journalists, students: “transcribe audio to text free no signup” | Smallest.ai 25MB free limit; turboscribe 3 transcripts daily; meetgeek 30 minutes. | G | a Whisper model of 40 MB or more |
| 57 | **Compare two PDFs**<br>`compare-pdf` | Marks what changed between two versions. | Contracts: “compare two pdf files online” | Ilovepdf uploads both files. | M | pdf.js, diff |
| 58 | **Repair a PDF**<br>`repair-pdf` | Rebuilds a file that will not open. | Broken downloads: “repair damaged pdf file online” | All upload the file; sejda stops at 200 pages, 50MB, 3 tasks per hour. | P | qpdf |
| 59 | **Images out of a PDF**<br>`pdf-images` | Saves each picture at its original size. | Designers: “extract images from pdf” | Wps.com uploads the file; other results are code libraries or desktop software. | M | pdf.js |
| 60 | **Dark PDF**<br>`invert-pdf` | White pages turn dark, photos stay. | Night readers: “invert pdf colors dark mode” | No web tool surfaced; only browser extensions, Mac apps and desktop settings. | P | pdf.js, pdf-lib |
| 61 | **Mark up a PDF**<br>`annotate-pdf` | Highlights and notes that other readers can see. | Students: “highlight and comment on pdf online” | Adobe.com uploads and asks sign-in; cloudinary and syncfusion upload the file. | M | pdf-lib, box editor |
| 62 | **Crop PDF margins**<br>`crop-pdf` | Cuts the white around scanned books. | E-reader owners: “crop pdf margins online” | Adobe.com asks sign-in; sejda stops at 200 pages, 50MB, 3 tasks per hour. | M | pdf-lib, box editor |
| 63 | **PDF booklet**<br>`pdf-booklet` | Orders the pages so a folded print reads right. | Zines, churches: “print pdf as booklet online” | Adobe and updf need desktop software. | P | pdf-lib |
| 64 | **Several pages per sheet**<br>`pdf-pages-per-sheet` | Two, four or nine slides on a page. | Students: “put multiple pdf pages on one sheet” | Mostly desktop software; cloudinary uploads the file. | P | pdf-lib |
| 65 | **Page numbers**<br>`pdf-page-numbers` | Adds them where you want, from the page you want. | Reports: “add page numbers to pdf” | Adobe.com uploads, asks sign-in, 100MB limit. | P | pdf-lib |
| 66 | **Remove blank pages**<br>`pdf-blank-pages` | Finds the empty backs of a scan. | Offices: “remove blank pages from pdf” | Cloudinary and smallpdf upload; rest is desktop software or scripts, Acrobat needs subscription. | P | pdf.js, pdf-lib |
| 67 | **Flatten a PDF**<br>`flatten-pdf` | Form fields and notes become part of the page. | People sending a filled form: “flatten pdf online” | Some upload the file; sejda stops at 200 pages per updf.com. | P | pdf-lib |
| 68 | **Attachments in a PDF**<br>`pdf-attachments` | Saves the files hidden inside a PDF. | Invoices in PDF/A-3: “extract attachments from pdf portfolio” | No web tool surfaced; only desktop plugins, code libraries and Acrobat. | P | pdf.js |
| 69 | **Subtitles on a video**<br>`burn-subtitles` | Draws an SRT on the picture. | Social posts: “add srt subtitles to video online” | Upload the video; ezgif caps 200MB. | M | mediabunny, fix-subtitles |
| 70 | **Crop a video**<br>`crop-video` | Cuts to vertical or square. | Social posts: “crop video online free” | Upload the video; movavi.com adds a watermark unless you pay; happyscribe keeps files an hour. | M | mediabunny, box editor |
| 71 | **Remove the sound**<br>`mute-video` | Drops the audio track without encoding again. | Privacy, stock clips: “remove sound from video online” | Upload the video; kapwing may watermark free exports. | P | mediabunny |
| 72 | **Rotate a video**<br>`rotate-video` | Turns a sideways clip without encoding again. | Phone clips: “rotate video online” | Upload the video; kapwing watermarks free exports, clideo limits size and length. | P | mediabunny |
| 73 | **Change video speed**<br>`speed-video` | Faster or slower, with the voice in tune. | Tutorials: “speed up video online” | Upload the video; adobe clips up to one hour. | M | mediabunny |
| 74 | **Photo from a video**<br>`video-frame` | Saves one frame at full size. | Parents, sports: “extract frame from video as image” | Ezgif and cloudinary upload the video; many results are code. | P | mediabunny |
| 75 | **Join audio files**<br>`join-audio` | One file from many. | Podcasts: “merge mp3 files online” | Upload the files; ezgif 200MB total limit. | M | mediabunny |
| 76 | **M4A to MP3 and WAV**<br>`audio-converter` | Voice memos in a format old devices play. | Phone recordings: “m4a to mp3” | Upload the file; convertio 1GB limit; mubert.com converts locally up to 500MB. | M | mediabunny |
| 77 | **Louder audio**<br>`audio-volume` | Raises a quiet recording without distortion. | Lectures: “increase mp3 volume online” | Upload the file; zamzar only preset boosts up to 300%. | P | WebAudio |
| 78 | **Remove silence**<br>`remove-silence` | Cuts the pauses out of a recording. | Podcasts: “remove silence from audio online” | Upload the audio. | M | WebAudio |
| 79 | **Voice recorder**<br>`voice-recorder` | Records and saves, nothing kept. | Anyone: “online voice recorder” | Virtualspeech.com uploads for MP3 conversion and keeps files 3 days. | P | MediaRecorder |
| 80 | **Edit MP3 tags**<br>`mp3-tags` | Title, artist and cover. | Music collectors: “edit mp3 tags online” | Mostly desktop software, extensions and add-ons; tagmp3.net uploads. | M | an ID3 writer |
| 81 | **Audio speed**<br>`audio-speed` | Slower for transcription or music practice. | Musicians: “change audio speed online keep pitch” | Ezgif uploads the file. | M | WebAudio |
| 82 | **Clean bookmarks**<br>`clean-bookmarks` | Removes repeated links from a browser's export. | People with old browsers: “remove duplicate bookmarks html file” | No web tool surfaced; only browser extensions. | P | none |
| 83 | **Kindle highlights**<br>`kindle-clippings` | My Clippings.txt by book, ready to copy. | Readers: “export kindle my clippings.txt” | Clippings.io uploads your file; rest are command line or desktop tools. | P | none |
| 84 | **Calendar to spreadsheet**<br>`ics-to-csv` | Hours and events as rows. | People who bill by the hour: “convert ics calendar to excel” | Nothing bad found in the results. | P | csv.ts |
| 85 | **FIT to GPX**<br>`fit-to-gpx` | A watch's file for other apps. | Runners, cyclists: “convert fit file to gpx” | Only desktop software and libraries surfaced; flaviocopes app is commercial. | M | a FIT reader |
| 86 | **TikTok history**<br>`tiktok-history` | What you watched, from TikTok's own export. | TikTok users: “tiktok watch history data download stats” | Nothing bad found in the results. | M | TubeTrace |
| 87 | **Open an EPUB**<br>`epub-reader` | Reads a book and remembers the page. | Students: “open epub file online” | Extensions to install; Google Play Books needs an account. | M | fflate |
| 88 | **Lock a file with a password**<br>`encrypt-file` | Encrypts any file and opens it again. | People using shared drives: “encrypt file with password online” | Jmp.sh uploads the file; rest are extensions or Store apps. | P | WebCrypto |
| 89 | **What is this file**<br>`identify-file` | Looks at the first bytes of a file with no name and says what opens it. | Everyone, once: “identify unknown file type online” | TrID online uploads the file and is for smaller files. | P | none |
| 90 | **Find duplicate files**<br>`duplicate-files` | Hashes a folder and lists the copies. | Full disks: “find duplicate files online browser” | Cloud extensions only; Cloud Duplicate Finder needs premium to delete. | P | file-hash |
| 91 | **Open Parquet**<br>`parquet-viewer` | Rows and columns, with CSV. | Data people: “open parquet file online” | Rowzero and gigasheet upload the file; extendsclass stops at 10MB. | P | hyparquet |
| 92 | **Open SQLite**<br>`sqlite-viewer` | Tables and queries. | Developers: “open sqlite db file online” | Mostly extensions; gigasheet uploads the database. | M | sql.js |
| 93 | **Watermark photos**<br>`watermark-photos` | The same mark on many photos. | Photographers: “add watermark to multiple photos online” | Fotor takes up to 50 images at a time; cloudinary uploads. | M | canvas, fflate |
| 94 | **Date on a photo**<br>`date-stamp-photo` | Prints the date the photo was taken on it. | Insurance, building sites: “add date stamp to photo online” | Upload the photo to a server. | P | exifr, canvas |
| 95 | **GIF from pictures**<br>`gif-from-images` | Order, speed, save. | Forums: “make gif from images online” | Upload the images; ezgif limit 200MB, resizes above 1920px, keeps files 1 hour. | M | gifenc |
| 96 | **Frames of a GIF**<br>`gif-frames` | Saves each frame as PNG. | Designers: “extract frames from gif” | Ezgif uploads the file; rest are code libraries. | P | ImageDecoder |
| 97 | **Photo to coloring page**<br>`photo-to-coloring-page` | Outlines to print. | Parents: “turn photo into coloring page free” | Wallpapers.com skips email only on first try; myedit uses credits. | M | canvas |
| 98 | **Certificates from a list**<br>`certificates` | One PDF for each name in a spreadsheet. | Courses: “generate certificates from excel list” | Certifier needs names and emails uploaded; certifyalot free trial stops at 100 certificates. | M | csv.ts, pdf-lib |
| 99 | **Bingo cards**<br>`bingo-cards` | Your words, as many cards as you need. | Teachers, parties: “bingo card generator printable free” | Nothing bad found in the results. | P | pdf-lib |
| 100 | **Name tracing sheet**<br>`name-tracing` | Dotted letters to write over. | Parents of small children: “name tracing worksheet generator” | Results are thin; many are spam-like pages on certtest.bart.gov. | M | pdf-lib, an open font |
| 101 | **Crossword maker**<br>`crossword-maker` | Lays out your words and clues. | Teachers: “crossword puzzle maker printable free” | Teacherscorner asks a free account for extras. | M | pdf-lib |
| 102 | **Email signature**<br>`email-signature` | HTML that Gmail and Outlook accept. | Small companies: “email signature generator free” | Mysignature free adds its branding; adobe needs its desktop app first. | P | none |
| 103 | **Resume**<br>`resume-builder` | Fills in and saves a PDF, no payment at the end. | Job seekers: “free resume builder no sign up no payment” | Resumebuilder.com and resume-now free tiers need an account. | G | pdf-lib |
| 104 | **Flashcards to print**<br>`flashcards` | Two columns become cards with a front and a back. | Students: “printable flashcard maker” | Nothing bad found in the results. | P | csv.ts, pdf-lib |
| 105 | **Photo collage**<br>`photo-collage` | A few layouts, full size. | Families: “photo collage maker free no signup” | Pixlr up to 10 images; slideuplift.com allows 2 free collages; canva needs sign-up. | M | canvas |
| 106 | **Split a photo into a grid**<br>`photo-grid` | Three, six or nine squares for a profile. | Instagram users: “split image for instagram grid” | Cloudinary uploads the image; many results are iOS apps. | P | canvas, fflate |
| 107 | **Clean text copied from a PDF**<br>`clean-pasted-text` | Joins broken lines and hyphens, keeps paragraphs. | Students: “remove line breaks from pdf text” | Nothing bad found in the results. | P | none |
| 108 | **Tournament bracket**<br>`bracket-maker` | Names in, a bracket to print. | Clubs: “tournament bracket maker free” | Sofascore free allows one active tournament; Bracket HQ free stops at 32 participants. | P | pdf-lib |

## Cut after the search

24 of the 132 did not make it.

- **The first results already do it well, in the browser:** microphone, webcam, keyboard, controller, screen and
  speaker tests, compare two lists, compare two images, circle crop, contact sheet, graph paper, STL viewer, PSD
  viewer (Photopea), GPX files (gpx.studio), font preview, certificate decoder, email headers, HAR cleaner,
  Discord package.
- **Free and easy to find:** printable calendar, time card, teleprompter.
- **Part of another one:** winmail.dat goes in the email reader (number 15), a Telegram export in the WhatsApp
  reader (number 5).

## Better inside a page that exists

The site has 122 tools nobody can reach from the menu. These requests are popular and belong in one of them, not
on a new page: a target size in KB (`image-optimize`), join, split and rotate a PDF (number 11 replaces the
three), PDF to JPG (`pdf-to-image`), a smaller PDF (`pdf-compress`), favicon (`favicon-generator`). The QR code page
is the first one made again this way, in wave 1: same address, new tool.
