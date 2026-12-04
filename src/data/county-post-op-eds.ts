import type { NewsFeedItem } from "../lib/news-api";
import { itmTrading, ITM_TRADING_PATH } from "./itm-trading";
import { midtermsPressRelease } from "./midterms-press-release";

export type CountyPostOpEd = {
  id: string; slug: string; path: string; category: string; title: string; deck: string;
  byline: string; publishedAt: string; paragraphs: readonly string[]; authorBio: string;
  authorName?: string;
  submittedBy?: string;
  source?: string;
  document?: { href: string; label: string };
  authorLink?: { path: string; label: string };
  video?: { src: string; poster: string; label: string; caption: string; moreUrl?: string };
};

export const dataCentersOpEd = {
  id: "county-post-op-ed-data-centers-rest-of-us",
  slug: "the-data-centers-and-the-rest-of-us",
  path: "/op-eds/the-data-centers-and-the-rest-of-us",
  category: "Opinion",
  title: "The Data Centers and the Rest of Us",
  deck: "What a Thursday night with a spreadsheet taught me about the fight over the Panhandle's newest neighbors",
  byline: "By Dan Rogers, The County Post",
  publishedAt: "2026-09-03T12:00:00-05:00",
  paragraphs: [
    "Last Thursday evening I sat down with a spreadsheet of 8,314 rows that needed sorting. I had already spent the better part of an hour doing it the old way — row by row, my eyes and a delete key — and I was about five hundred rows in when I stopped and handed the job to an artificial intelligence tool instead. It finished the whole thing, checked its own work, and handed it back in about ten minutes.",
    "I sat there looking at it and thought: well. I guess I ought to appreciate those data centers everybody's fighting about.",
    "I say that as a man with real questions about them. The grid strain is not imaginary. The water draw is not imaginary. And the property tax arrangements some of these projects arrive with deserve a harder look than they usually get. If you're worried about what these facilities mean for your electric bill and your aquifer, you're not a Luddite — you're paying attention.",
    "But I want to try to hold both halves of this honestly, because I don't think anybody else in the conversation is bothering to.",
    "Here's what the data centers actually do, as best I can explain it. Think of them as schools. The great racks of computers are where the machines learn — where millions of miles of driving video get crunched into a system that can drive, where mountains of text get crunched into a tool that can sort a candidate list or draft a contract or read an X-ray. The learning is centralized and enormous. But then the learned thing graduates and goes to work out in the world — in the car, in the shop, in the tractor, on my desk in Amarillo. The data center is not a puppet-master running everything on a string. It's the schoolhouse. And the reason there's a land rush to build schoolhouses is that the students, once trained, turn out to be useful nearly everywhere.",
    "How useful? History gives us a clue, and also a warning about timing. When electricity arrived, factories bolted electric motors onto their old steam-driven layouts and got almost nothing for it — for thirty years. The big productivity gains came only when a new generation rebuilt the factory floor around what electricity made possible. The invention wasn't the payoff. Reorganizing the work was. Computers followed the same pattern: on every desk for years before the numbers moved.",
    "I believe we're at the front edge of the same story. The gains I found on a Thursday night didn't come from the technology existing — it had existed for a while. They came the moment I reorganized my own work around it. Multiply that adjustment across every ranch office, machine shop, clinic, and county clerk's office in the country and you get a productivity boost that could be the biggest in a generation. Skip the adjustment and you get expensive buildings and a disappointed country. Both futures are still on the table.",
    "Which brings me to the fight, and to a criticism I'd level at the technology companies and their friends in Washington: you never made the case. A transformation this size, landing this fast, in communities that bear its costs up front — the grid, the water, the construction traffic, the tax abatements — needed to be explained, patiently, county by county, the way the oil and gas industry learned to do over a hundred years. Instead, the projects arrived as done deals. Announcements instead of conversations. And into the space where the explanation should have been, fear moved in — as it always does, and as it always deserves to when nobody bothers to answer the questions.",
    "The costs of this transition are local and immediate. The benefits are broad and delayed. That gap is real, and pretending it isn't — in either direction — is how you get a public that trusts nobody on the subject.",
    "So here is where I land, and where I think this newspaper lands. The question in front of every county where these projects land is not \"data centers, good or bad.\" That question is already settled by economics far above our pay grade; they are coming. The question that is actually ours to answer, county by county, is: what's the deal? What do these specific projects pay into these specific school districts and county budgets? What do they draw from the grid and the water table, in numbers, on paper? What jobs are permanent and what jobs leave when the concrete cures? Who at the commissioners' table is asking, and what did they get answered before they voted?",
    "Those are knowable facts, and this paper intends to go get them and print them — the favorable ones and the unfavorable ones alike. That's the coverage a community that bears the costs is owed, and it's the conversation the companies should have started themselves.",
    "In the meantime, I'll keep using the tools the schoolhouses produce, keep my eye on the water table, and keep believing a community can be glad for the future and unafraid to ask it hard questions at the same time. That's not a contradiction. Around here, we just call it good business.",
  ],
  authorBio: "Dan Rogers is the publisher of The County Post and a Texas Panhandle cattleman.",
} as const;

// Paragraphs mark the author's emphasis with **double asterisks**.
export const texasMailerOpEd = {
  "id": "county-post-op-ed-texas-parents-transgender-mailer",
  "slug": "texas-parents-deserve-answers-about-the-transgender-mailer",
  "path": "/op-eds/texas-parents-deserve-answers-about-the-transgender-mailer",
  "category": "Opinion",
  "title": "Texas Parents Deserve Answers About the Transgender Mailer",
  "deck": "The most important question may not be what the pamphlet says. It is: Who sent it, and why?",
  "byline": "By Kristin Griswold, The County Post",
  "publishedAt": "2026-10-22T13:49:03-05:00",
  "paragraphs": [
    "There is something deeply unsettling about opening your mailbox and finding a glossy pamphlet addressed not to you, but to your child.",
    "That is what parents across Texas have reported in recent days. The publication, titled the “Texas Trans & LGBTQ+ Student Resource Guide,” presents itself as a resource for transgender and LGBTQ+ students. It discusses student rights, finding support outside the family, emancipation and other sensitive subjects.",
    "But the most important question may not be what the pamphlet says.",
    "It is: **Who sent it, and why?**",
    "That question matters because the organization prominently associated with the mailer, the Transgender Education Network of Texas, says it did not author, approve or distribute the material. TENT has publicly denied involvement, and reporting by The Texas Tribune found that the entity identified as the “Texas Transgender Student Union” was registered as a Wyoming LLC only in September.",
    "The timing also deserves scrutiny. The mailers began appearing as early voting started for the November 2026 election. No public evidence has yet established who paid for the mailing or who ultimately directed it.",
    "That uncertainty should concern Texans across the political spectrum.",
    "Parents who oppose transgender advocacy may understandably be angry that material concerning their children arrived without their knowledge. Parents who support transgender children should be equally concerned if an outside organization is falsely using the names and reputations of legitimate nonprofits to communicate with families.",
    "And everyone should be concerned when political tactics deliberately blur the line between advocacy and deception.",
    "There is an important distinction here: **protecting children and respecting parents does not require denying that transgender young people exist.** Nor does concern about transgender advocacy require assuming that every organization supporting LGBTQ+ youth is acting improperly.",
    "But neither should parents be expected to accept anonymous or misleading political communications involving their children without asking questions.",
    "The pamphlets reportedly direct students toward outside organizations and discuss what students can do if their parents do not support them. That is precisely the kind of material that deserves transparency about its authorship, funding and purpose.",
    "If the mailer was genuinely intended as a student resource, its sponsors should have no reason to hide.",
    "If it was designed primarily to provoke parents during an election, Texans deserve to know that, too.",
    "And if someone intentionally made the pamphlet appear to come from organizations that had nothing to do with it, that raises an entirely different set of questions about accountability.",
    "Already, the controversy has produced consequences beyond political arguments. TENT has reported backlash and threats after the mailers were attributed to the organization. Other nonprofits have also reportedly been dragged into the controversy after their names or contact information circulated online.",
    "That is not healthy political discourse.",
    "Texas parents are perfectly capable of deciding what they believe about transgender issues. They do not need anonymous operatives manufacturing outrage on their behalf.",
    "The proper response now is simple: **find out who did it.**",
    "Who created the Texas Transgender Student Union? Who financed the printing and postage? Who obtained the mailing lists? Who authorized the use of other organizations' names and websites? Was the mailer part of a political campaign? And did anyone intentionally attempt to mislead Texas families?",
    "Those questions deserve answers from investigators, election officials and anyone else with the authority to follow the money and the paper trail.",
    "Most Texans can disagree passionately about transgender policy, parental rights and the role of schools. That disagreement is part of democracy.",
    "But democracy depends on something more basic than agreement:",
    "**We need to know who is talking to us.**",
    "Texas parents should demand nothing less."
  ],
  "authorBio": "Kristin Griswold is a contributor to The County Post. The views expressed in this column are those of the author."
} as const;

export const millennialVoiceOpEd = {
  "id": "county-post-op-ed-millennial-generation-voice",
  "slug": "the-millennial-generation-has-a-voice-are-we-using-it",
  "path": "/op-eds/the-millennial-generation-has-a-voice-are-we-using-it",
  "category": "Opinion",
  "title": "The Millennial Generation Has a Voice. Are We Using It?",
  "deck": "Our generation has found its voice. Now we must decide how to use it.",
  "byline": "By Kristin Griswold, The County Post",
  "publishedAt": "2026-10-13T16:45:26-05:00",
  "paragraphs": [
    "Millennials have spent much of their adult lives navigating extraordinary change. We came of age during the rise of the internet, witnessed the aftermath of September 11, entered the workforce during or after the Great Recession, and have experienced profound shifts in the economy, technology, and American political life.",
    "We are a generation that has never been short on opinions, ideas, or expectations for the future.",
    "Yet an important question remains: Are we translating those opinions into meaningful civic participation?",
    "Born between 1981 and 1996, millennials are now approximately 30 to 45 years old. We are raising families, building careers, operating businesses, paying taxes, and contributing to our communities. The decisions being made in city halls, county courthouses, school board meetings, the Texas Legislature, and Washington, D.C., directly affect our daily lives.",
    "We have reached an age when our generation should be an established and consistent presence in the democratic process.",
    "And yet, participation remains uneven.",
    "Political discussion has never been more accessible. Social media provides an immediate platform for expressing frustration, debating public policy, and questioning elected leadership.",
    "But expressing an opinion and exercising civic responsibility are not necessarily the same thing.",
    "A thoughtful social media post can raise awareness. A community conversation can inspire action. Public criticism can hold elected officials accountable.",
    "These are valuable forms of engagement.",
    "But they do not replace the importance of understanding the issues, researching candidates, and participating in elections.",
    "For millennials who feel disconnected from the political process, the reasons are often complicated. Some have lost confidence in political institutions. Others feel that neither major party adequately represents their priorities. Many are balancing demanding careers, family responsibilities, and financial pressures.",
    "These concerns deserve acknowledgment.",
    "However, disengagement does not remove the influence of government from our lives. It simply means decisions continue to be made without our participation.",
    "In the Texas Panhandle, civic engagement is about far more than presidential elections or national political debates.",
    "Local government decisions influence the quality of our roads, the management of public resources, public safety, economic development, and the educational opportunities available to our children.",
    "County commissioners, city council members, school board trustees, and other local officials make decisions that directly shape the communities we call home.",
    "Yet these elections often receive considerably less public attention than national contests.",
    "It is worth asking ourselves how many of us can identify our local elected representatives, explain their responsibilities, or describe the issues currently before them.",
    "An informed electorate begins with an understanding of government at every level.",
    "Civic responsibility does not belong to any political party, ideology, or generation.",
    "Republicans, Democrats, independents, and those who identify with neither major party all have a place in the democratic process.",
    "Meaningful participation does not require agreement. It requires a willingness to become informed, consider differing perspectives, and recognize the importance of public decisions.",
    "Nor should voting be the beginning and end of our civic involvement.",
    "Attending public meetings, communicating with elected officials, volunteering in our communities, and seeking reliable information are all ways to contribute to a healthier civic culture.",
    "Democracy is strengthened when citizens remain engaged between election cycles, not simply when a national contest captures their attention.",
    "Encouraging greater participation also requires recognizing that voting is not equally convenient for everyone.",
    "Work schedules, childcare responsibilities, transportation challenges, unfamiliar election procedures, and difficulty accessing clear information can all discourage participation.",
    "Rather than assuming that every nonvoter is indifferent, communities should consider how to make reliable election information more accessible.",
    "Employers, civic organizations, educational institutions, community leaders, and local media all have opportunities to help residents better understand the electoral process.",
    "An informed citizen should know how to verify registration, locate accurate election information, learn about candidates, and understand the offices appearing on a ballot.",
    "Making that information available is an important public service.",
    "For many millennials, civic participation now carries an additional responsibility: the example we establish for our children.",
    "The next generation is watching how we discuss public affairs, respond to disagreements, evaluate information, and engage with our communities.",
    "We can demonstrate that political differences do not have to become personal hostility and that responsible citizenship involves more than expressing dissatisfaction.",
    "We can teach our children that public service matters, that elected officials are accountable to the people they represent, and that understanding government is part of understanding the world around them.",
    "These lessons begin long before a young person casts a first ballot.",
    "Millennials are no longer the emerging generation of American adults. We are firmly established in the workforce, in our communities, and in the institutions that shape public life.",
    "Our concerns about affordability, education, healthcare, economic opportunity, and the future are legitimate. So are our expectations of transparency, accountability, and responsible leadership.",
    "But those expectations are most meaningful when accompanied by informed civic engagement.",
    "We do not have to agree on every issue to recognize the value of participation. We do not have to share political beliefs to understand that representative government depends on the involvement of the people it serves.",
    "The question before millennials is not whether we have something to say.",
    "We clearly do.",
    "The question is whether we are willing to make civic participation a consistent part of our lives.",
    "Our generation has found its voice. Now we must decide how to use it."
  ],
  "authorBio": "Kristin Griswold is a contributor to The County Post. The views expressed in this column are those of the author."
} as const;

export const enoughAboutTheOtherGuyOpEd = {
  "id": "county-post-op-ed-enough-about-the-other-guy",
  "slug": "enough-about-the-other-guy",
  "path": "/op-eds/enough-about-the-other-guy",
  "category": "Opinion",
  "title": "Enough About The Other Guy",
  "deck": "Perhaps candidates should spend a little less time telling us about the person running against them and a little more time telling us about themselves.",
  "byline": "By Kristin Griswold, The County Post",
  "publishedAt": "2026-10-27T12:32:54-05:00",
  "paragraphs": [
    "Turn on the television. Check your mailbox. Scroll through social media. Open a website. Before long, chances are you will encounter another political advertisement telling you why you should be afraid of the other candidate.",
    "One candidate is supposedly too extreme. Another is allegedly out of touch. One can't be trusted. The other has a terrible record. One will destroy everything we value, while the other will somehow save it all.",
    "After a while, it becomes difficult to remember what any of the candidates actually intend to do.",
    "Political advertising has become a constant part of modern life, particularly during election season. Candidates and political groups spend enormous amounts of money trying to get our attention. Yet too often, those messages seem to tell us more about what a candidate thinks is wrong with the opponent than what the candidate believes is right for the community.",
    "That should concern all of us, regardless of political party.",
    "There is certainly a place for candidates to point out differences. Voters deserve to know about voting records, past statements, policy positions and decisions that may affect the public. Holding elected officials accountable is an important part of democracy.",
    "But there is a difference between informing voters about a legitimate disagreement and simply trying to make the other person look bad.",
    "Instead of another advertisement explaining why an opponent is supposedly unfit for office, wouldn't it be refreshing to hear a candidate say:",
    "Here is what I believe.",
    "Here is what I want to accomplish.",
    "Here is how I plan to pay for it.",
    "Here is what I would do differently.",
    "And here is what I will do if you give me your vote.",
    "Those are the answers voters can actually use.",
    "The problem with attack-oriented advertising is that it can leave voters with plenty of reasons to dislike candidates but very little information about what those candidates would actually do once elected.",
    "And governing is about more than winning an election.",
    "Whether the office is local, state or federal, the people elected will eventually have to sit down, make decisions, negotiate, set priorities and live with the consequences of those decisions. Campaign advertisements rarely show us that side of politics.",
    "Perhaps candidates should spend a little less time telling us about the person running against them and a little more time telling us about themselves.",
    "Tell us about your experience.",
    "Tell us your priorities.",
    "Tell us what problems you believe need to be addressed.",
    "Tell us what you would change—and what you would leave alone.",
    "Tell us what your plans would cost.",
    "Tell us what you believe government should and should not be doing.",
    "And, perhaps most importantly, tell us what you will be willing to compromise on when circumstances require it.",
    "Voters don't need candidates to agree with one another. In fact, disagreement is a natural and necessary part of a democracy.",
    "What voters need is enough information to make their own judgments.",
    "So the next time another political advertisement appears on the screen and begins with everything wrong with \"the other candidate,\" perhaps we should ask a simple question:",
    "\"That's interesting. But what are you going to do?\"",
    "That is the conversation worth having.",
    "And it is one that could make elections a lot more informative—and a lot less exhausting—for everyone."
  ],
  "authorBio": "Kristin Griswold is a contributor to The County Post. The views expressed in this column are those of the author."
} as const;

// Published at the short path /gop. Paragraphs use **bold**, _italic_ and [link](https://…) marks.
export const potterGopSuitOpEd = {
  "id": "county-post-potter-county-gop-hand-count-suit",
  "slug": "gop",
  "path": "/gop",
  "category": "Opinion",
  "title": "Potter County GOP Asks Federal Court to Hand Count Paper Ballots in Statewide Race Before Certification",
  "deck": "The 27-page complaint, filed Oct. 27 in Amarillo, seeks no damages and does not challenge any past result. Read the full filing below.",
  "byline": "By Kristin Griswold, The County Post",
  "publishedAt": "2026-11-02T11:30:00-06:00",
  "paragraphs": [
    "_Editor's note: The publisher of The County Post, Daniel L. Rogers, is a named plaintiff in this case and the Chairman of the Potter County Republican Party. This story is drawn from the court filing, which is linked in full._",
    "_Election Day is Tuesday, Nov. 3. Polls are open 7 a.m. to 7 p.m. Find your polling place and sample ballot at [TheBallotBox.com](https://theballotbox.com/?utm_source=thecountypost&utm_medium=referral&utm_campaign=gop_lawsuit_2026&utm_content=ballotbox_link_top)._",
    "AMARILLO — The Potter County Republican Party and its chairman filed a class-action lawsuit in federal court here Oct. 27 asking a judge to require Texas county election officials to hand count the paper ballots in the statewide federal race and compare the count to machine totals before the results are certified.",
    "The case, _Potter County Republican Party v. Benge_, No. 2:26-cv-00215, was filed in the Amarillo Division of the U.S. District Court for the Northern District of Texas. It names Potter County Elections Administrator Christy Benge in her official capacity only, as the proposed representative of a defendant class of all Texas county election administrators. The complaint states that \"no damages are being sought against Defendant Benge.\"",
    "**What the suit asks for.** The plaintiffs seek a preliminary and permanent injunction barring certification of the statewide federal race until all paper ballots have been hand-counted and compared to the electronic tabulation. If the hand count differs from the machine results, the complaint asks that the certified result be based on the paper count. If it does not, the machine results would stand.",
    "**What it does not ask for.** Paragraph 8 of the complaint states that the plaintiffs \"do not seek to prevent voting, postpone Election Day, invalidate lawfully cast ballots, or require wholesale replacement of voting equipment,\" and \"do not seek to challenge and do not seek to invalidate any provision of the Texas election code.\" Paragraph 32 states that the plaintiffs do not \"allege that any past Potter County election results were altered, or inaccurately reported.\"",
    "**The basis for the claim.** The suit is brought under 42 U.S.C. § 1983 and the Due Process and Equal Protection Clauses of the Fourteenth Amendment. It argues that where a voting system tabulates votes from a barcode or QR code the voter cannot read, certifying results without a complete comparison to the human-readable paper record creates \"an unjustified and avoidable risk of undetected tabulation error\" in federal elections.",
    "The complaint relies on recent federal actions. It cites July 2026 Department of Homeland Security grant conditions requiring a post-election manual audit of at least 5 percent of paper ballots in federal elections and a transition away from barcode and QR-code systems; letters from Homeland Security Secretary Markwayne Mullin dated Aug. 24 and Sept. 2, 2026, concerning foreign-made components in voting equipment and the Help America Vote Act's paper-record requirement; and a 2024 Office of the Director of National Intelligence assessment that China, Iran and Russia \"have the technical capability to access some U.S. election-related networks and systems.\"",
    "**Existing Texas law.** Texas already requires a post-election hand-count audit when electronic voting systems are used, under Election Code § 127.201. The audit covers randomly selected locations with a statutory minimum of 1 percent or three locations, whichever is greater. The complaint contends that the sample is insufficient for the one race that appears on every ballot in the state.",
    "**Who is involved.** The plaintiffs are the Potter County Republican Party and Daniel Rogers, individually and as a registered Potter County voter. The complaint states that Rogers intends to vote in the Nov. 3 election and that the Potter County voting system will tabulate his ballot. Plaintiffs are represented by the Woodfill Law Firm of Houston, Decker Jones of Fort Worth, and the Dick Law Firm of Houston. The case is assigned to Judge Matthew J. Kacsmaryk. Questions about the case are being referred to lead counsel Jared Woodfill of the Woodfill Law Firm.",
    "In a statement to The County Post, Jared said, “What we did was recognize the risks already identified by Homeland Security who issued a report about potential weaknesses in the system that could expose us to adversaries such as Iran, North Korea, or Russia, for example. To ensure integrity, we are asking for a hand count to verify accuracy.”",
    "Christy Benge, the Elections Administrator with the Potter County Elections Office, declined to comment this morning when reached by The County Post staff.",
    "**[Read the full complaint](https://mylocalgop.com/tx/potter/statement?utm_source=thecountypost&utm_medium=referral&utm_campaign=gop_lawsuit_2026&utm_content=read_full_complaint)**",
    "Election Day is Tuesday, Nov. 3. Polls are open 7 a.m. to 7 p.m. Find your polling place and sample ballot at [TheBallotBox.com](https://theballotbox.com/?utm_source=thecountypost&utm_medium=referral&utm_campaign=gop_lawsuit_2026&utm_content=ballotbox_link_bottom).",
    "_Source documents cited in the complaint:_ [ODNI 2024 Annual Threat Assessment](https://www.dni.gov/files/ODNI/documents/assessments/ATA-2024-Unclassified-Report.pdf) · [NIC declassified memorandum on foreign threats to U.S. elections](https://www.dni.gov/files/ODNI/documents/assessments/NICM-Declassified-Foreign-Threats-to-US-Elections-After-Voting-Ends-in-2024.pdf) · [Tex. Elec. Code § 127.201](https://statutes.capitol.texas.gov/Docs/EL/htm/EL.127.htm#127.201) · [2020 House Administration Committee hearing on voting system vendors](https://nsarchive.gwu.edu/document/24853-document-75-house-committee-house-administration-2020-election-security-perspectives)"
  ],
  "authorBio": "Kristin Griswold is a contributor to The County Post."
} as const;

export const paxtonRallyOpEd = {
  id: "county-post-op-ed-paxton-rally-dont-spray-the-kitchen",
  slug: "r",
  path: "/op-eds/r",
  category: "Opinion",
  title: 'Potter County GOP chairman to Paxton rally: "Don\'t spray the kitchen"',
  deck: "Dan Rogers used a story about an ant and a roach to tell Republicans still sore from the primary what a ticket-split costs. Watch the full remarks below.",
  byline: "By Daniel L. Rogers, The County Post",
  publishedAt: "2026-10-27T13:00:14-05:00",
  video: {
    src: "https://d2mwhhov0un9j4.cloudfront.net/paxton/big-texan-full-v1.mp4",
    poster: "/editorial/paxton-rally.webp",
    label: "Full recording of the Ken Paxton rally in Amarillo",
    caption: "Full rally recording · 37 minutes, 20 seconds. Includes introductory remarks.",
  },
  paragraphs: [
    "AMARILLO — Potter County Republican Chairman Dan Rogers took the stage before a packed room of several hundred voters at Ken Paxton's rally Monday night — a weeknight crowd that turned out on short notice — with a message aimed less at the Paxton faithful in the room than at the Republicans who weren't there: the ones still nursing a grudge from the spring primary.",
    "Rogers got the call to speak that afternoon.",
    '"Primaries are about the candidate," Rogers told the crowd. "General elections are about the party. In the primary you pick who you want. In the general you decide which party holds the gavel."',
    "Then he told them a story.",
    "## The ant and the roach",
    '"There was an ant who hated the roach. Couldn\'t stand him. Hated him so much that one day he got hold of a can of insecticide and sprayed the whole kitchen. Got the roach, too. Killed every living thing in the room — including himself.',
    '"We just came through a primary. It was hard, and some folks on our side are still sore about it. I understand. But here\'s how the system works.',
    '"The Constitution doesn\'t hand power to a single senator. It hands it to whichever party has fifty-one. That party picks the Majority Leader. That party decides what comes to the floor, which judges get confirmed, whether the President\'s agenda moves or dies in committee. One seat in Texas can be the difference between Chuck Schumer running the Senate or Republicans running it.',
    '"So a Republican who stays home next week or splits his ticket because he\'s still sore about the primary, isn\'t punishing Ken Paxton. He\'s spraying the kitchen."',
    "The room, loud during most of Rogers’ remarks, went quiet for that one.",
    '"It is the party\'s job to get our nominee elected," Rogers went on. "All of our nominees, from the top of the ballot to the bottom. That\'s what a party is for. We picked our man. The picking is over. Now we go to work."',
    "## Why it matters this week",
    "The arithmetic behind the speech is simple. Recent statewide polling shows the Senate race within the margin of error, with Democrat James Talarico holding roughly 98 percent of his party's voters while Paxton holds closer to 88 percent of his. The gap is almost entirely Republicans who voted for Sen. John Cornyn in the primary and haven't decided whether to come home.",
    "Rogers, who ran a long list of Paxton's record as attorney general — the border fights with Washington, the deportation-freeze lawsuit, the Big Tech privacy settlements, the 2020 election litigation — said the record wasn't really the point.",
    '"That\'s not a politician\'s record. That\'s a fighter\'s record. And that\'s who we nominated," he said. "Now here\'s what I really came to say."',
    "He closed with an ask rather than a pitch: call every Republican you know who hasn't voted, skip the argument about the primary, and ask one question — who do you want running the United States Senate?",
    '"You\'ve got a choice. Use it," Rogers said. "Ken Paxton is my pick. Go make him yours."',
    "## Before you put the phone down",
    "Early voting ends Friday, Oct. 30. Election Day is Tuesday, Nov. 3. Find your polling location and hours at https://theballotbox.com",
    "The County Post covers the Panhandle's counties, courthouses, and campaigns. Get the stories first — subscribe free at TheCountyPost.com.",
  ],
  authorBio: "Daniel L. Rogers, Publisher\nThe County Post\n1000 S. Jefferson Street, Amarillo, TX 79101\nTheCountyPost.com | dan@thecountypost.com\n(866) 756-1776 Office | (806) 646-6448 Direct",
} as const;

// Submitted by Stan Roberts to the national desk on November 2, 2026.
export const globalAiBubbleOpEd = {
  id: "county-post-op-ed-is-the-global-ai-bubble-popping",
  slug: "is-the-global-ai-bubble-popping",
  path: "/op-eds/is-the-global-ai-bubble-popping",
  category: "Opinion",
  title: "Is the Global AI Bubble Popping?",
  deck: "Stan Roberts of ITM Trading compares AI investment, debt and market concentration in China and the United States.",
  byline: "By Stan Roberts, ITM Trading",
  authorName: "Stan Roberts",
  publishedAt: "2026-11-02T17:31:19.057Z",
  paragraphs: [
    "China may be the FIRST country to burst the AI bubble. Its stock market, the world’s 2nd-largest, is now OFFICIALLY in a bear market. Its blue-chip CSI 300 has now fallen -20% from its peak.",
    "Mainland stocks have lost $2.4T since May. What caused? AI. Over the past 2 years, investors piled into Chinese AI stocks until they made up 42% of the entire market.",
    "By the peak, the STAR 50, China’s AI index, shares sold for 250x earnings. But the profits never caught up to the prices, and investors started selling. By late October, the index had fallen 40%, erasing $480B.",
    'AI makers MiniMax and Zhipu down over -85%. Unitree, Moore Threads, and MetaX all cut in half. "The stock market later evolved into a speculative crazy bull," said Beijing-based fund manager Dong Baozhen. "And now we see the bubble bursting."',
    'With AI stocks running to 42% of China\'s market capitalization and 57% of turnover across mainland-listed A-shares and Hong Kong\'s H-shares, according to Goldman Sachs, few in a market dominated by small investors have escaped pain.',
    "How big is the bubble in the US vs China? China Bubble vs USA Bubble stats:",
    "China's broader non-financial sector credit (including corporate, local government, and household debt) has surpassed 300% of GDP (macro leverage ratio hitting ~308%), and China's national/official debt sits around $18.7 trillion (~$13,000 per citizen)",
    "Non-financial sector credit has surpassed 259% of GDP in the US. The total U.S. national debt stands at roughly $40.34 trillion (~$120,406 per citizen).",
    "China - Capex-to-operating-cash-flow for China's large platforms sits at around 50%",
    "U.S. AI-related capital expenditures for top cloud players run around $600 billion to $700 billion, consuming roughly 93% of operating cash flow.",
    "Right now, in the US industry trackers (like Compare the Cloud) estimate that AI-linked and AI-enabling companies make up about 62% of the S&P 500 market cap, with a tighter core of 58 direct AI-building companies (chips, models, software, security) representing 47.13% of the index weight.",
    "Contagion appears to be spreading, and the bubble is a lot larger than previous cycles.",
    "Source: [Reuters — China’s AI bubble has already burst](https://www.reuters.com/world/china/china-ai-bubble-has-already-burst-2026-10-26/)",
  ],
  authorBio: "Stan Roberts is a Senior Analyst at ITM Trading, a sponsor of The County Post. The views expressed in this column are those of the author.",
  authorLink: {
    path: ITM_TRADING_PATH,
    label: "Learn More About The Author Stan Roberts & ITM Trading",
  },
} as const;

// Submitted by Stan Roberts to the national desk on November 5, 2026.
export const stockMarketWipeoutOpEd = {
  id: "county-post-op-ed-stock-market-wipeout-ai-debt",
  slug: "stock-market-wipeout-ai-debt",
  path: "/op-eds/stock-market-wipeout-ai-debt",
  category: "Opinion",
  title: "Biggest Single Day Wipeout in U.S. Stock Market History (Over $2 Trillion Lost in first hour of trading)",
  deck: "Stan Roberts of ITM Trading weighs in on the stock market selloff, AI data center debt and the risks of construction and power delays.",
  byline: "By Stan Roberts, ITM Trading",
  authorName: "Stan Roberts",
  publishedAt: "2026-11-05T21:39:27.114Z",
  paragraphs: [
    "Biggest Single Day Wipeout in U.S. Stock Market History: $2.8 Trillion. - The previous record was during the Covid crash ($2.69 Trillion).",
    "- It could get worse - On X: @marcopaper - AI stocks are already under heavy selling pressure today, with growing fears of a Democratic crackdown on advanced AI.",
    "- But an even bigger problem is developing in the $45.6 BILLION AI data center debt market.",
    "Companies have borrowed billions to build massive AI data centers, but investors are now getting worried about whether these projects will generate enough money to repay their debts.",
    "- And the warning signs are already showing up.",
    "• CoreWeave's unsecured bonds have traded at yields near 15%, a sign of serious financial stress.",
    "• Some CoreWeave bonds have already lost over 10 points in price since September.",
    "• Only 1 out of 20 tracked data center bonds requires tenants to start paying rent once buildings are ready, even without electricity.",
    "- This means construction or power delays could leave companies with huge debt payments but little rental income. And some Democratic lawmakers have already pushed to prevent taxpayer bailouts for failing AI companies.",
    "- With Democrats now controlling Congress, AI companies could face tougher restrictions, rising borrowing costs and less political support if their projects run into serious financial trouble.",
    "- If these problems continue, some projects could face defaults, potentially triggering even more selling across AI stocks and bonds.",
    "(One of my colleagues texted a reminder that AI and Chip stocks lost approx. $5 trillion in October....",
    `Time to seriously consider protecting what you do have. Call Stan Roberts @ ITM Trading toll-free at [${itmTrading.phone}](${itmTrading.phoneHref}) or [contact Stan online](${itmTrading.inquiryUrl}).`,
    "[https://x.com/macropaperr/status/2118440694738198547?s=19](https://x.com/macropaperr/status/2118440694738198547?s=19)",
  ],
  authorBio: "Stan Roberts is a Senior Analyst at ITM Trading, a sponsor of The County Post. The views expressed in this column are those of the author.",
  authorLink: {
    path: ITM_TRADING_PATH,
    label: "Learn More About The Author Stan Roberts & ITM Trading",
  },
} as const;

export const midtermsOpEd: CountyPostOpEd = {
  id: "potter-county-gop-2026-midterms-press-release",
  slug: "2026-midterms",
  path: "/2026-midterms",
  category: "Press release",
  title: midtermsPressRelease.title,
  deck: midtermsPressRelease.releaseLine,
  byline: midtermsPressRelease.contact,
  authorName: "Dan Rogers",
  source: "Potter County Republican Party · Press release",
  publishedAt: midtermsPressRelease.publishedAt,
  paragraphs: midtermsPressRelease.paragraphs.map(({ text, heading }) => heading ? `## ${text}` : text),
  authorBio: "",
  document: { href: midtermsPressRelease.documentPath, label: "Download the original press release (.docx)" },
};

// Submitted by BA Perryman to the national desk on November 10, 2026.
export const piaEventsOpEd = {
  id: "county-post-op-ed-pia-events",
  slug: "pia-events",
  path: "/op-eds/pia-events",
  category: "Opinion",
  title: "PIA Events",
  deck: "Patriots In Action will be at the Silver Spurs Trade Shows at Midland Horseshoe Pavilion this weekend.",
  byline: "By BA Perryman",
  authorName: "BA Perryman",
  source: "Patriots In Action · PIA Events",
  publishedAt: "2026-11-10T16:31:57.679Z",
  paragraphs: [
    "Patriots In Action will be at the Silver Spurs Trade Shows at Midland Horseshoe Pavilion this weekend. Go to [PIAEVENTS.COM](https://piaevents.com/) for more info.",
    "Patriotism starts at the local level. Discover how you can connect with neighbors and stay informed on local issues in your area. What local issue matters most to you right now?",
    "Patriots In Action Trailer Store TT5 Patriots InAction",
    "#LocalNews #CommunityFirst #GetInvolved #AmericanPatriots",
  ],
  authorBio: "",
} as const;

// Submitted by Kristin Griswold to the national desk on November 20, 2026, the day after the Cincinnati Zoo
// announced Fiona's death. The pasted body's repeated headline and "Opinion" label, and a stray citation
// label ("Cincinnati Zoo & Botanical Garden+1"), are left out; the wording is otherwise as submitted.
export const fionaOpEd = {
  id: "county-post-op-ed-fiona-the-hippo",
  slug: "we-all-lost-something-when-fiona-the-hippo-died",
  path: "/op-eds/we-all-lost-something-when-fiona-the-hippo-died",
  category: "Opinion",
  title: "We All Lost Something When Fiona the Hippo Died",
  deck: "In a time when nearly everything seems to divide us, Fiona managed to unite people who otherwise might have very little in common.",
  byline: "By Kristin Griswold, The County Post",
  publishedAt: "2026-11-20T17:08:30.689Z",
  paragraphs: [
    "Somehow, the death of a hippo can make a whole lot of people feel like they have lost a friend. And this week, millions of people discovered just how true that can be when Fiona, the beloved Cincinnati Zoo hippopotamus, died at nearly 10 years old.",
    "Fiona's story was never supposed to be as extraordinary as it became. Born prematurely in January 2017, weighing just 29 pounds, she faced an uphill battle from the very beginning. The odds were against her, but a dedicated team of caretakers worked around the clock to keep her alive. The world watched, cheered and eventually fell in love with a hippo who had no idea she had become one of the most recognizable animals in America.",
    "And now, that story has come to a heartbreaking end.",
    "Fiona died after accidentally ingesting a knit hat that entered her habitat. The Cincinnati Zoo's veterinary and animal care teams tried desperately to help her, but ultimately, they were unable to save her.",
    "It is easy to dismiss the sadness surrounding the death of an animal as sentimentalism. After all, she was a hippo. She lived in a zoo. Most of us never stood beside her habitat, much less touched her or fed her. Yet Fiona somehow became something more than an animal people viewed on a screen.",
    "She became a shared experience.",
    "In a time when nearly everything seems to divide us, Fiona managed to unite people who otherwise might have very little in common. People followed her milestones, laughed at her antics, watched her grow and celebrated her victories. Her story didn't ask us to pick a side, defend an ideology or argue about the latest controversy. It simply gave us something to smile about.",
    "Maybe that's why her loss feels so personal.",
    "Fiona's life was a lesson in perseverance. She began life fragile and uncertain, and through extraordinary care and determination, she survived and thrived. Her story reminded us that sometimes the smallest, most vulnerable among us can become the biggest source of inspiration.",
    "But her death also serves as a reminder of our responsibility toward the animals with whom we share this world. A hat may seem like an insignificant object to a visitor, but what we casually toss, drop or leave behind can have devastating consequences. Fiona's death is a painful reminder that carelessness can carry a cost far greater than we ever imagine.",
    "There will be no more Fiona videos to brighten an ordinary day. No more watching her splash, play or lumber around her habitat. But the joy she brought doesn't disappear simply because she is gone.",
    "Perhaps that is the real legacy of Fiona the Hippo. She reminded us that joy can come from the most unexpected places, that perseverance is worth celebrating, that compassion matters and that sometimes an animal can touch the hearts of millions without ever knowing why.",
    "Fiona was, in her own way, a little piece of happiness in a complicated world.",
    "And that is worth mourning.",
  ],
  authorBio: "Kristin Griswold is a contributor to The County Post. The views expressed in this column are those of the author.",
} as const;

// Submitted by Stan Roberts to the national desk on November 30, 2026.
export const mellonNvidiaOpEd = {
  id: "county-post-op-ed-jim-mellon-nvidia-sp-500",
  slug: "jim-mellon-nvidia-sp-500",
  path: "/op-eds/jim-mellon-nvidia-sp-500",
  category: "Opinion",
  title: "This billionaire bought Nvidia in anticipation of Jensen Huang’s return — and warns the S&P 500 could fall by a third",
  deck: "",
  byline: "Submitted by Stan Roberts, ITM Trading",
  submittedBy: "Stan Roberts",
  source: "ITM Trading",
  publishedAt: "2026-11-30T22:02:14.027Z",
  paragraphs: [
    "(via MarketWatch) - This billionaire bought Nvidia in anticipation of Jensen Huang’s return — and warns the S&P 500 could fall by a third - If you want a happy Christmas don’t have all your money into U.S. stocks, advises billionaire Jim Mellon.",
    "- Shortly before the announcement of Jensen Huang’s dramatic return to Nvidia Monday, the investor Jim Mellon was interviewed for a podcast and lamenting his short-term bet buying Nvidia stock last week: “It was foolish of me to try and catch a falling knife.”",
    "- Fast forward barely two hours and the explanation Mellon gave for buying Nvidia — “there’s a possibility Jensen Huang goes back to Nvidia in which case there could be a massive short squeeze, it makes real money” — was looking prophetic. As was his follow-up remark: “It’s a 50/50 possibility and one would think the share price will go up 20% straight away.”",
    "- “If you want to have a happy Christmas, I wouldn’t be shoving all your money into U.S. stocks at this point,” he warns. Mellon thinks the recent listings of SpaceX represent the peak of the market and said he put on a short position on the space-exploration company.",
    "- He cannot understand why investors would buy high-risk stocks like Oracle when their bonds are offering yields north of 15%.",
    "- The massive capital-expenditure outlay of the hyper-scalers is the most obvious reason why Mellon is bearish on the artificial-intelligence sector, but he had some negative things to say about the overly optimistic assumptions of the whole sector.",
    "- Regarding Anthropic in particular, and CEO Dario Amodei’s boast that AI would cure all diseases in the next decade, Mellon was scathing: “It’s like listening to an elementary school child talking about something he doesn’t really know anything about.”",
  ],
  authorBio: "",
  authorLink: { path: ITM_TRADING_PATH, label: "More from Stan Roberts & ITM Trading" },
} as const;

const holidayFamilyOpEd = {
  id: "county-post-op-ed-holiday-family",
  slug: "the-holidays-are-about-family",
  path: "/op-eds/the-holidays-are-about-family",
  category: "Opinion",
  title: "The Holidays Are About Family — But Healthy Families Don't Have to Be Perfect",
  deck: "The holidays will never be perfect, because families aren't perfect. But they can be meaningful.",
  byline: "By Kristin Griswold, The County Post",
  authorName: "Kristin Griswold",
  publishedAt: "2026-12-04T16:45:55.757Z",
  paragraphs: [
    "There is something about the holiday season that brings family to the forefront of our minds. The decorations go up, familiar songs fill the air, invitations are extended, and expectations begin to build. We picture gatherings around a dinner table, laughter in the living room, children opening presents, and generations coming together to celebrate.",
    "But for many people, the holidays aren't quite that picture-perfect.",
    "Family relationships can be complicated. Old disagreements resurface, personalities clash, long-standing resentments find their way into conversations, and sometimes the people we love most are also the people who challenge us the most. Add holiday stress, financial pressures, travel, busy schedules, and the expectation that everyone should be cheerful, and even the healthiest family can feel the strain.",
    "Perhaps this is the perfect time of year to remind ourselves what a healthy family dynamic really looks like.",
    "First, it starts with understanding that **being family does not mean we always have to agree.** Healthy families can disagree without becoming disagreeable. They can have different political views, religious beliefs, lifestyles, and opinions without turning every gathering into a debate or a battleground. Respect does not require agreement, and love should never be conditional on everyone thinking alike.",
    "Second, healthy family relationships require boundaries. We sometimes confuse family loyalty with an obligation to tolerate everything. It is perfectly reasonable to decide what subjects are off-limits, how much time we can comfortably spend together, and what behavior we are unwilling to accept. Boundaries are not acts of hostility. They are often what allow relationships to survive.",
    "There is also something to be said for letting go of the need to revisit every disagreement. Not every comment deserves a response. Not every difference needs to be settled before dessert. Sometimes the most mature thing we can do is change the subject, offer a little grace, or simply choose not to participate in an argument.",
    "And let's not forget the importance of inclusion. Holidays can be especially difficult for those who are grieving, recently divorced, estranged from relatives, financially struggling, or spending the season alone. A healthy family makes room for people who may not fit the traditional holiday mold. It recognizes that happiness cannot be demanded and that everyone carries something we may know nothing about.",
    "Perhaps one of the greatest gifts we can give one another is the freedom to be human. Parents make mistakes. Adult children make their own choices. Siblings grow in different directions. Grandparents have expectations, and younger generations have their own ideas about how life should be lived. Healthy families recognize that relationships must evolve. Holding people hostage to who they were ten or twenty years ago prevents everyone from moving forward.",
    "Most importantly, we should remember that children are watching. They notice how adults speak to one another, how disagreements are handled, whether apologies are offered, and whether kindness is extended even when people are frustrated. The family traditions they remember may not be the expensive gifts or elaborate meals. They may remember whether they felt welcome, whether they were heard, and whether the adults around them treated one another with respect.",
    "None of this means families must pretend everything is wonderful. Sometimes relationships are genuinely unhealthy, and distance may be necessary. Reconciliation takes effort from more than one person, and forgiveness does not mean allowing someone to repeatedly hurt you. There is a difference between making peace and simply keeping the peace at your own expense.",
    "As we move through another holiday season, perhaps we should spend less time worrying about creating the perfect celebration and more time creating a healthy environment.",
    "Put down the phone. Listen a little longer. Be generous with compliments and careful with criticism. Don't measure love by the price of a present or the number of hours someone spends at your table. Reach out to someone who may be alone. And when disagreements arise, remember that winning an argument is rarely worth damaging a relationship.",
    "The holidays will never be perfect, because families aren't perfect. But they can be meaningful.",
    "At the end of the day, a healthy family isn't one that never argues, never disappoints, or always gets along. It is one where people feel respected, where differences are allowed, where apologies matter, and where love is demonstrated through actions rather than simply assumed because of a shared last name.",
    "Maybe that is the holiday gift we all need most: a little more understanding, a little less judgment, and the recognition that the greatest family tradition we can pass along is how we treat one another.",
    "**After all, the best holiday memories aren't necessarily made around a perfect table. They're made when the people sitting around it feel loved, accepted, and at peace.**",
  ],
  authorBio: "Kristin Griswold is a contributor to The County Post. The views expressed in this column are those of the author.",
} as const;

// /gop stays pinned first; the remaining articles are newest first on every opinion desk.
export const countyPostOpEds: readonly CountyPostOpEd[] = [potterGopSuitOpEd, holidayFamilyOpEd, mellonNvidiaOpEd, fionaOpEd, piaEventsOpEd,stockMarketWipeoutOpEd, midtermsOpEd, globalAiBubbleOpEd, paxtonRallyOpEd, enoughAboutTheOtherGuyOpEd, texasMailerOpEd, millennialVoiceOpEd, dataCentersOpEd];

export const featuredCountyPostOpEds: NewsFeedItem[] = countyPostOpEds.map((article) => ({
  id: article.id,
  title: article.title,
  link: article.path,
  source: article.source ?? "The County Post",
  publishedAt: article.publishedAt,
  description: article.deck,
  categories: ["Opinion", "The County Post"],
}));

export function prependFeaturedCountyPostOpEds(items: NewsFeedItem[]) {
  const remainingItems = items.filter((item) => !featuredCountyPostOpEds.some((featured) =>
    item.id === featured.id || item.title.trim().toLowerCase() === featured.title.toLowerCase(),
  ));
  return [...featuredCountyPostOpEds, ...remainingItems];
}
