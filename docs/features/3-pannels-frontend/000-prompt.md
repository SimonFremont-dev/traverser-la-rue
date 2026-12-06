# 4 pannels frontend

This feature is meant to rework the existing frontend using modern React
and define the basic workflow of the app.

## General definitions

- User information: user information is composed of multiple interdependant
  concepts
  - names
  - experience: list of professional experience with possibly:
    - dates of begining and end
    - a compagny
    - a list of **skills**
  - personnal projects: list of professional projects with possibly:
    - a date of begining and end
    - a list of **skills**
  - education: a list of education with:
    - name of the school, diploma or certification
    - a list of **skills**

## 1 - main pannel

The main pannel is meant to allow the user to create and update its profile
information.

At the start, the user prompts his name and can add experiences, educations
or personnal projects.

Once these informations added to the profile, the user can select one of
these to add skills to it using a second pannel.

At the bottom of the main pannel, a save button allows to save all the information.

Once a job offer is loaded the common skills are highlighted in the main
pannel and checkboxes appear next to each experience to choose whether or
not to set the experience in the final resume content.

A button on the bottom allows to export the final resume data. The data
is ordered by experience, education and projects in separate sections.

The main pannel should always be visible and allow the use to update his
information at all times (when building his profile and when matching an
offer).

## 2 - skill pannel

The skill pannel opens up when an experience, project
or education is selected. The pannel opens on the
right of the main pannel and allows to select skills
from the postgreSQL list of skills.
In the case that the user wants to add a skill
that isn't listed in the postgreSQL database he
can create custom skills that are stored in his
own SQLite database.

## 3 - job offer pannel

The job offer pannel is meant to load a job offer
either using a job offer link or pasting a text.

It is open on the left of the main pannel and allows
to load the offer.
Once the offer is loaded then the user can press
a button to match his informations with the job
offer.
