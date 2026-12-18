"""Idempotent starter catalog. Inserts missing resources, then rates any unrated ones with the AI.

Run: cd /app/backend && python seed.py          (insert + rate)
     cd /app/backend && python seed.py --no-ai  (insert only)
"""

import asyncio
import sys

from lib.ai_rater import RaterError, rate_resource
from lib.db import db, ensure_indexes
from lib.subjects import SUBJECTS_BY_SLUG
from models.resource import Resource

STARTER = [
    # Data Structures & Algorithms
    ("Data Structures and Algorithms (Prof. Naveen Garg)", "https://nptel.ac.in/courses/106102064", "NPTEL / IIT Delhi", "dsa", "video",
     "Classic IIT Delhi lecture series covering lists, trees, hashing, sorting and graph algorithms."),
    ("6.006 Introduction to Algorithms", "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/", "MIT OpenCourseWare", "dsa", "course",
     "MIT's core algorithms course with lecture videos, notes, problem sets and exams."),
    ("Algorithms Specialization (Tim Roughgarden)", "https://www.coursera.org/specializations/algorithms", "Coursera / Stanford", "dsa", "course",
     "Four-course specialization on divide and conquer, graphs, greedy and dynamic programming."),
    # Machine Learning
    ("Machine Learning Specialization (Andrew Ng)", "https://www.coursera.org/specializations/machine-learning-introduction", "Coursera / DeepLearning.AI", "machine-learning", "course",
     "Beginner-friendly ML specialization with Python labs on regression, neural nets and recommenders."),
    ("CS229: Machine Learning", "https://cs229.stanford.edu/", "Stanford University", "machine-learning", "course",
     "Stanford's mathematically rigorous ML course with lecture notes and problem sets."),
    ("Introduction to Machine Learning (IIT Madras)", "https://nptel.ac.in/courses/106106139", "NPTEL / IIT Madras", "machine-learning", "video",
     "NPTEL course on ML foundations: regression, classification, SVMs, ensembles and clustering."),
    # Operating Systems
    ("Operating Systems: Three Easy Pieces", "https://pages.cs.wisc.edu/~remzi/OSTEP/", "University of Wisconsin-Madison", "operating-systems", "book",
     "Free textbook on virtualization, concurrency and persistence."),
    ("6.1810 Operating System Engineering (xv6)", "https://pdos.csail.mit.edu/6.1810/", "MIT CSAIL", "operating-systems", "course",
     "Hands-on OS course where students extend the xv6 teaching kernel."),
    # Computer Networks
    ("CS144: Introduction to Computer Networking", "https://cs144.github.io/", "Stanford University", "computer-networks", "course",
     "Stanford networking course where you build a TCP implementation step by step."),
    ("Computer Networking: A Top-Down Approach - Video Lectures", "https://gaia.cs.umass.edu/kurose_ross/online_lectures.htm", "UMass Amherst (Kurose & Ross)", "computer-networks", "video",
     "Author-recorded lectures accompanying the Kurose & Ross textbook."),
    # Signals & Systems
    ("6.003 Signals and Systems", "https://ocw.mit.edu/courses/6-003-signals-and-systems-fall-2011/", "MIT OpenCourseWare", "signals-systems", "course",
     "MIT course on LTI systems, Fourier, Laplace and Z-transforms with recitations."),
    ("Electrical Engineering: Circuit Analysis (Khan Academy)", "https://www.khanacademy.org/science/electrical-engineering", "Khan Academy", "electric-circuits", "interactive",
     "Short videos and exercises on circuit analysis, from Ohm's law to op-amps."),
    # Electric Circuits
    ("6.002 Circuits and Electronics", "https://ocw.mit.edu/courses/6-002-circuits-and-electronics-spring-2007/", "MIT OpenCourseWare", "electric-circuits", "course",
     "Anant Agarwal's foundational circuits course with full lecture videos."),
    ("Lessons in Electric Circuits", "https://www.allaboutcircuits.com/textbook/", "All About Circuits", "electric-circuits", "book",
     "Free online textbook series covering DC, AC, semiconductors and digital circuits."),
    # Thermodynamics
    ("5.60 Thermodynamics & Kinetics", "https://ocw.mit.edu/courses/5-60-thermodynamics-kinetics-spring-2008/", "MIT OpenCourseWare", "thermodynamics", "course",
     "MIT lectures on the laws of thermodynamics, free energy and equilibrium."),
    ("Thermodynamics (Khan Academy Physics)", "https://www.khanacademy.org/science/physics/thermodynamics", "Khan Academy", "thermodynamics", "video",
     "Intuitive videos on temperature, heat, laws of thermodynamics and heat engines."),
    # Linear Algebra
    ("18.06 Linear Algebra (Gilbert Strang)", "https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/", "MIT OpenCourseWare", "linear-algebra", "course",
     "Gilbert Strang's legendary linear algebra lectures with problem sets."),
    ("Essence of Linear Algebra", "https://www.3blue1brown.com/topics/linear-algebra", "3Blue1Brown", "linear-algebra", "playlist",
     "Animated, geometry-first series building intuition for vectors, transforms and eigenvalues."),
    ("Linear Algebra (Khan Academy)", "https://www.khanacademy.org/math/linear-algebra", "Khan Academy", "linear-algebra", "interactive",
     "Video lessons and practice on vectors, matrix transformations and alternate bases."),
]


async def main(with_ai: bool) -> None:
    await ensure_indexes()
    inserted = 0
    for title, url, org, subject, rtype, desc in STARTER:
        if await db.resources.find_one({"url": url}, {"_id": 1}):
            continue
        res = Resource(title=title, url=url, organisation=org, subject=subject, type=rtype,
                       description=desc, source="seed")
        await db.resources.insert_one(res.model_dump())
        inserted += 1
    print(f"inserted {inserted} starter resources")
    if not with_ai:
        return
    unrated = await db.resources.find({"rating": None}, {"_id": 0}).to_list(500)
    for i, doc in enumerate(unrated, 1):  # sequential: one in-flight AI request at a time
        try:
            rating = await rate_resource(doc, SUBJECTS_BY_SLUG[doc["subject"]]["name"])
        except RaterError as exc:
            print(f"[{i}/{len(unrated)}] FAILED {doc['title']}: {exc}")
            continue
        await db.resources.update_one({"id": doc["id"]}, {"$set": {"rating": rating.model_dump()}})
        print(f"[{i}/{len(unrated)}] {rating.overall:.1f} {doc['title']}", flush=True)


if __name__ == "__main__":
    asyncio.run(main(with_ai="--no-ai" not in sys.argv))
