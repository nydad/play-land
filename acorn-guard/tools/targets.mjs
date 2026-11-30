// Two independent 1× seeds per stage. Medians use the mean of the middle pair.
export const TARGETS = [
  {killsMin:270,barn:[80,95]}, {killsMin:270,barn:[45,75]},
  {killsMin:275,barn:[45,75]}, {killsMin:280,barn:[30,65]},
  {killsMin:285,barn:[30,65]}, {killsMin:290,barn:[30,65]},
  {killsMin:295,barn:[15,50]}, {killsMin:300,barn:[15,50]},
];
export const stageMinutes=[3.5,5], campaignMinutes=[32,40];

// Normal bot, 1×, independent opening boards, seeds 1 and 2. Peak is the larger field count.
// Army is combat acorns invested at the opening of wave three. Other values are two-seed medians.
export const SNAPSHOTS = [
  {killsMin:331.2,peak:135,barn:94.5,minutes:3.812639,army:1694.5,crest:61,packetWindows:4.5,quietWindows:6.5},
  {killsMin:306.11,peak:84,barn:60.5,minutes:4.415139,army:6700.5,crest:58.5,packetWindows:15,quietWindows:3},
  {killsMin:378.36,peak:125,barn:48.125,minutes:4.160556,army:14657,crest:66.5,packetWindows:11.5,quietWindows:1},
  {killsMin:309.82,peak:202,barn:42.875,minutes:4.90375,army:23099.5,crest:100.5,packetWindows:13,quietWindows:8},
  {killsMin:318.0,peak:188,barn:48,minutes:4.72625,army:32426.5,crest:80,packetWindows:14,quietWindows:2.5},
  {killsMin:352.87,peak:203,barn:60,minutes:4.899444,army:42695,crest:92,packetWindows:18,quietWindows:6},
  {killsMin:341.14,peak:257,barn:31.5,minutes:4.995139,army:48779.5,crest:77,packetWindows:13.5,quietWindows:0.5},
  {killsMin:371.11,peak:233,barn:28.75,minutes:4.586528,army:57940.5,crest:73.5,packetWindows:11.5,quietWindows:1},
];
