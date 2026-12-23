# User journey (`journey`)

A user journey lists the steps a person goes through and how satisfied they are at each one.

## Sections, steps and scores

A step is `who: step [score]`. The score goes from 1, bad, to 5, good. `section` groups the steps that belong together.

```pluvaelia
journey
title Visit to the doctor
section Before
Patient: Book a time [3]
Patient: Fill in the form [2]
section At the clinic
Patient: Check in [4]
Patient: See the doctor [5]
```

## Several people

Separate people with commas; each gets a color of their own. A color at the end of a section or a step paints that one.

```pluvaelia
journey
title Hiring
section Apply #dbeafe
Applicant: Send the letter [3]
Recruiter: Read it [4]
section Talk
Applicant, Recruiter: First call [4]
Applicant, Recruiter, Team: Interview [3]
section Decide
Applicant: Wait for an answer [1] #fecaca
Applicant, Recruiter: Sign [5]
```
