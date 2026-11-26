import re
RAW = [
("MODULE I", [
 ("UNIT 1 – BUILDING BLOCKS OF OOPS", [
  ("Introduction", ["Java Buzzwords","OOP Principles","Data Types","Operators","Control Statements","Type Conversion and Casting","Arrays"]),
  ("Classes and Methods", ["Classes","Methods","Objects","Constructors","Static","Access Control","String Class","String Tokenizer"])]),
 ("UNIT 2 – INHERITANCE", [(None, ["Basics of Inheritance","Types of Inheritance","Abstract Classes","Interfaces","Final Keyword","Packages"])])]),
("MODULE II", [
 ("UNIT 1 – OVERLOADING AND INTERFACES", [(None, ["Method Overloading","Constructor Overloading","this Keyword","super Keyword","Polymorphism","Method Overriding","Implementing Interfaces","Extending Interfaces","Accessing Packages","Importing Packages"])]),
 ("UNIT 2 – EXCEPTION HANDLING", [(None, ["Concepts of Exception Handling","Types of Exceptions","Built-in Exceptions","try","catch","throw","throws","finally"])]),
 ("UNIT 3 – MULTITHREADING", [(None, ["Concepts of Thread","Thread Priorities","Multithreading","Daemon Thread","Synchronization"])])]),
]
slug = lambda t: re.sub(r'[^a-z0-9]+','-',t.lower()).strip('-')
TOPICS, TREE = [], []
for m, units in RAW:
    mo = {"name": m, "units": []}
    for u, groups in units:
        uo = {"name": u, "groups": []}
        for g, ts in groups:
            go = {"name": g, "topics": []}
            for t in ts:
                d = {"title": t, "slug": slug(t), "module": m, "unit": u, "group": g}
                TOPICS.append(d); go["topics"].append(d)
            uo["groups"].append(go)
        mo["units"].append(uo)
    TREE.append(mo)
BY_SLUG = {t["slug"]: i for i, t in enumerate(TOPICS)}
