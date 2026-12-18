"""Fixed catalogue of engineering subjects the app rates resources for."""

SUBJECTS: list[dict] = [
    {"slug": "dsa", "name": "Data Structures & Algorithms", "branch": "Computer Science",
     "description": "Arrays to graphs, complexity analysis, greedy, DP and algorithm design."},
    {"slug": "machine-learning", "name": "Machine Learning", "branch": "Computer Science",
     "description": "Supervised and unsupervised learning, neural networks and model evaluation."},
    {"slug": "operating-systems", "name": "Operating Systems", "branch": "Computer Science",
     "description": "Processes, scheduling, memory, concurrency and file systems."},
    {"slug": "computer-networks", "name": "Computer Networks", "branch": "Computer Science",
     "description": "Layers, TCP/IP, routing, congestion control and network programming."},
    {"slug": "signals-systems", "name": "Signals & Systems", "branch": "Electronics",
     "description": "LTI systems, convolution, Fourier, Laplace and Z-transforms."},
    {"slug": "electric-circuits", "name": "Electric Circuits", "branch": "Electrical",
     "description": "Circuit laws, network theorems, transients, AC analysis and op-amps."},
    {"slug": "thermodynamics", "name": "Thermodynamics", "branch": "Mechanical",
     "description": "Laws of thermodynamics, entropy, cycles and properties of fluids."},
    {"slug": "linear-algebra", "name": "Linear Algebra", "branch": "Mathematics",
     "description": "Vector spaces, matrices, eigenvalues, SVD and their engineering uses."},
]

SUBJECTS_BY_SLUG = {s["slug"]: s for s in SUBJECTS}
