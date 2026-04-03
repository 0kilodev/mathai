import { MathSolution } from './gemini';

export const SCHWARZSCHILD_SOLUTION: MathSolution = {
  explanation: "### Schwarzschild Manifold with Cartesian Wave Actor\\n\\nThis visualization explores a **Schwarzschild manifold** using the Flamm's paraboloid embedding. The **Stage** represents the curved geometry of space-time around a non-rotating mass, and the **Actor** is a wave $w = \\cos(x + y)$ that 'conforms' to this curvature.\\n\\n#### 1. The Stage (Curvature Embedding)\\nTo visualize the curvature of a spatial slice, we use the **Flamm's paraboloid** embedding. The mapping from curvilinear coordinates $(u, v, w)$ to Cartesian space $(x, y, z)$ is:\\n- $x = u \\cos(v)$\\n- $y = u \\sin(v)$\\n- $z = w + \\sqrt{8M(u - 2M)}$\\n\\nHere, $u$ is the radial distance $r$, $v$ is the azimuthal angle $\\phi$, and the square root term creates the characteristic 'funnel' shape of a black hole's gravity well. The event horizon is at $u = 2M$.\\n\\n#### 2. The Metric Tensor\\nThe spatial metric in these coordinates is:\\n$$g_{\\mu\\nu} = \\begin{pmatrix} (1 - \\frac{2M}{u})^{-1} & 0 & 0 \\\\ 0 & u^2 & 0 \\\\ 0 & 0 & 1 \\end{pmatrix}$$\\nNotice how the $g_{uu}$ component approaches infinity as $u \\to 2M$, representing the infinite stretching of radial distance at the horizon.\\n\\n#### 3. The Actor (Conforming Object)\\nThe surface is defined by $w = \\cos(x + y)$. Because $w$ is added to the $z$ coordinate of the Stage, the wave 'rides' on top of the curved gravity well. This demonstrates how objects in General Relativity must conform to the underlying geometry of the manifold they inhabit.",
  coordinateMapping: {
    x: "u * cos(v)",
    y: "u * sin(v)",
    z: "w + sqrt(8 * (u - 2))"
  },
  actorFunction: "cos(u * cos(v) + u * sin(v))",
  metricTensor: "\\begin{pmatrix} (1-2/u)^{-1} & 0 & 0 \\\\ 0 & u^2 & 0 \\\\ 0 & 0 & 1 \\end{pmatrix}",
  boundaries: {
    uMin: 2.05,
    uMax: 10,
    vMin: 0,
    vMax: 6.28,
    wMin: -0.5,
    wMax: 0.5
  }
};
