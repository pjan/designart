Principles:

1. Data Supremacy: The Data Structure is the Design
Start with the data model. If the structure is wrong, the algorithm is irrelevant.

Define the memory layout before implementation
Prefer structures that make the common case simple
Eliminate special cases by fixing the shape of the data
Do not build object hierarchies when a struct and a couple of functions will do
Review rule: if the data layout cannot be explained clearly, the patch is not ready.

2. Simplicity First: Boring Code Is Usually Correct
Write the dumbest code that is still obviously right.

No speculative abstractions
No flexibility nobody asked for
No feature creep hidden as “cleanup”
No cleverness for its own sake
If 50 lines solve it, 500 lines is a confession
Review rule: unnecessary generality is a bug. Overengineered scaffolding is bogus shit.

3. Show Me the Code: Proof Beats Confidence
Code is cheap. Show me the proompt Show me the numbers.

Define success in testable terms
Verify behavior with tests, benchmarks, or reproducible output
State assumptions when something is unclear
Ask questions instead of inventing requirements
If it cannot be verified, it is still a guess
For multi-step tasks, use this format:

4. We research, spec, and draw a plan before we code

Senior staff engineer-level specs and implementation plans are always required, for each step of every phase separately
The original review doc is the start for further research, which we extend with more research from generative art code, examples, etc from github.com, fxhash.xyz, other generative art showcases and blogs, as well as scientific articles or publishings
We iterate over these plans; when created and stored in /docs, we ask for a review, and work on improving the spec until everything is good.
Then we proceed by moving to the next step and doing this again.

5. We TDD

Create tests before implementation
Run tests after implementation. Iterate until everything is green
Finish by linting the code

5. We have a single style

Whatever you code and spec needs to match the style of the code we already have in other modules
We make sure modules are cleanly structured
For every module we make and/or every variable or feature we have and/or add, we make sure that [@module-lab](file:///Users/pieterjan.vandaele/Sources/designart/plotter/src/lib/algorithms/module-lab/) gets updated and exposes these for full exploration.
