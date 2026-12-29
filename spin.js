// The face and tread have different projections. Keep the silhouette, contact
// shadow and studio lighting fixed while the user spins the wheel.
(() => {
  const button = document.querySelector('#spin');
  const wheel = button.querySelector('.wheel');
  const img = wheel.querySelector('img');
  const canvas = wheel.querySelector('canvas');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  const tau = 2 * Math.PI;
  let render, animation, angle = 0;

  function projectedWheel() {
    const gl = canvas.getContext('webgl', {antialias:false, alpha:true});
    if (!gl) return null;
    const program = gl.createProgram();
    function attach(type, code) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER, `
      attribute vec2 point;
      varying vec2 uv;
      void main(){
        gl_Position = vec4(point, 0., 1.);
        uv = vec2(.5 + .5 * point.x, .5 - .5 * point.y);
      }`);
    attach(gl.FRAGMENT_SHADER, `
      precision highp float;
      varying vec2 uv;
      uniform sampler2D photo;
      uniform float angle;
      // Perspective projection of the rim, measured on the original still.
      const vec2 center = vec2(.676, .504);
      const vec2 radius = vec2(.251, .417);
      vec2 perspective(vec2 p, float k) {
        return vec2(p.x+k, p.y*sqrt(1.-k*k))/(1.+k*p.x);
      }
      // Map a point along the visible arc of the tread to a nearby groove.
      vec4 tread(float a, float shift){
        float b = a + shift;
        return texture2D(photo, uv + vec2(.335*(cos(a)-cos(b)),.5*(sin(b)-sin(a))));
      }
      void main(){
        vec4 original = texture2D(photo, uv);
        vec2 face = (uv-center)/radius;
        float r = length(face);
        vec4 result = original;
        if (r < 1.03) {
          float s = sin(angle), c = cos(angle);
          vec2 pos = perspective(face, .107);
          pos = mat2(c,-s,s,c)*pos;
          vec2 sampleAt = center + perspective(pos, -.107)*radius;
          vec4 rim = texture2D(photo, sampleAt);
          result = mix(rim,original,smoothstep(.975,1.03,r));
        } else {
          float a = asin(clamp(2.*uv.y-1.,-.999,.999));
          float x = uv.x - .335*(1.-cos(a));
          float amount = smoothstep(.025,.065,x)*(1.-smoothstep(.325,.38,x));
          amount *= 1.-smoothstep(.92,1.42,abs(a));
          if(amount > 0.){
            float pitch = 6.2831853/25.;
            float phase = fract(angle/pitch);
            vec4 treadColor = mix(tread(a,phase*pitch),tread(a,(phase-1.)*pitch),smoothstep(.1,.9,phase));
            result.rgb = mix(original.rgb,treadColor.rgb,amount*treadColor.a);
          }
        }
        gl_FragColor = result;
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    const point = gl.getAttribLocation(program, 'point');
    gl.enableVertexAttribArray(point);
    gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    const rotation = gl.getUniformLocation(program, 'angle');
    return value => {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.uniform1f(rotation,value);
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
  }

  // For browsers without WebGL, turn just the clipped elliptical rim.
  function simpleWheel() {
    const layer = img.cloneNode();
    layer.alt = '';
    layer.style.clipPath = 'ellipse(25% 41.5% at 67.6% 50.4%)';
    layer.style.transformOrigin = '67.6% 50.4%';
    wheel.append(layer);
    return value => {
      layer.hidden = !value;
      layer.style.transform = 'scaleX(.602) rotate(' + value + 'rad) scaleX(1.661)';
    };
  }

  function stop() {
    cancelAnimationFrame(animation);
    angle = 0;
    if (render && canvas.hidden) render(0);
    canvas.hidden = true;
    img.style.visibility = '';
    animation = null;
  }

  function spin(turns) {
    if (!img.naturalWidth) return;
    if (reduced.matches) {
      if (turns > 1) wheel.animate([{filter:'brightness(1.3)'},{filter:'brightness(1)'}], {duration:200});
      return;
    }
    if (animation && turns === 1) return;
    cancelAnimationFrame(animation);
    const size = Math.min(1152, Math.ceil(wheel.offsetWidth * devicePixelRatio));
    if (canvas.width !== size) canvas.width = canvas.height = size;
    if (!render) {
      try { render = projectedWheel(); } catch { render = null; }
      if (!render) render = simpleWheel();
      else render.projected = true;
    }
    if (render.projected) {
      canvas.hidden = false;
      img.style.visibility = 'hidden';
    }
    const start = angle;
    const end = (Math.floor(start/tau) + turns) * tau;
    const duration = turns === 1 ? 1650 : 2250;
    const time = performance.now();
    function frame(now) {
      const progress = Math.max(0,(now-time)/duration);
      if (progress >= 1) return stop();
      // Angular speed decays to zero as the wheel coasts to a stop.
      angle = start + (end-start)*(1-Math.pow(1-progress, 2.4));
      render(angle);
      animation = requestAnimationFrame(frame);
    }
    frame(time);
  }
  wheel.addEventListener('pointerenter', event => {
    if (hover.matches && event.pointerType === 'mouse') spin(1);
  });
  button.addEventListener('click', () => spin(2));
  reduced.addEventListener('change', stop);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    stop();
    render = null;
  });
})();
