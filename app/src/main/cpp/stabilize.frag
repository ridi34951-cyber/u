#version 450
layout(set = 0, binding = 0) uniform sampler2D yPlane;
layout(set = 0, binding = 1) uniform sampler2D uPlane;
layout(set = 0, binding = 2) uniform sampler2D vPlane;
layout(push_constant) uniform Params {
    float angle; float offsetX; float offsetY; float crop; float rotation; float invWidth; float invHeight;
} pc;
layout(location = 0) in vec2 vUv;
layout(location = 0) out vec4 outColor;
vec2 mirrorUv(vec2 p) { return vec2(1.0) - abs(mod(p, 2.0) - vec2(1.0)); }
vec2 orientUv(vec2 p) {
    if (pc.rotation > 45.0 && pc.rotation < 135.0) return vec2(p.y, 1.0 - p.x);
    if (pc.rotation > 135.0 && pc.rotation < 225.0) return vec2(1.0 - p.x, 1.0 - p.y);
    if (pc.rotation > 225.0 && pc.rotation < 315.0) return vec2(1.0 - p.y, p.x);
    return p;
}
vec3 sampleRgb(vec2 uv) {
    float yy = texture(yPlane, uv).r;
    float uu = texture(uPlane, uv).r - 0.5;
    float vv = texture(vPlane, uv).r - 0.5;
    float c = max(0.0, yy - 0.0625);
    return clamp(vec3(1.1643*c + 1.5958*vv, 1.1643*c - 0.3917*uu - 0.8129*vv, 1.1643*c + 2.0170*uu),0.0,1.0);
}
vec3 naturalRange(vec3 color, float luma) {
    // Gentle SDR tone curve: compress upper highlights and lift lower-mid shadows.
    // This cannot recover clipped sensor detail; it reduces harsh contrast in recorded frames.
    float shadow = 0.075 * (1.0 - smoothstep(0.02, 0.52, luma));
    float highlight = max(luma - 0.68, 0.0);
    float compressed = luma - highlight * 0.48;
    float mapped = clamp(compressed + shadow, 0.0, 1.0);
    float ratio = mapped / max(luma, 0.025);
    vec3 toned = color * ratio;
    // Protect chroma against shadow/highlight tonal changes, avoiding a strong HDR look.
    float sat = mix(1.0, 0.94, smoothstep(0.72, 1.0, luma));
    float newLuma = dot(toned, vec3(0.2126,0.7152,0.0722));
    toned = mix(vec3(newLuma), toned, sat);
    return clamp(toned,0.0,1.0);
}
vec4 sampleMirror(vec2 p) {
    vec2 uv = mirrorUv(orientUv(p));
    vec3 rgb = sampleRgb(uv);
    float luma = dot(rgb, vec3(0.2126,0.7152,0.0722));
    rgb = naturalRange(rgb,luma);
    return vec4(rgb,1.0);
}
void main() {
    vec2 p = (vUv - vec2(0.5)) * pc.crop;
    float cr = cos(pc.angle), sr = sin(pc.angle);
    p = mat2(cr,-sr,sr,cr)*p;
    float aspect = pc.invHeight/max(pc.invWidth,1e-7);
    vec3 ray = vec3(p.x*aspect,-p.y,1.0);
    float cy=cos(pc.offsetX), sy=sin(pc.offsetX), cp=cos(pc.offsetY), sp=sin(pc.offsetY);
    ray=vec3(cy*ray.x-sy*ray.z,ray.y,sy*ray.x+cy*ray.z);
    ray=vec3(ray.x,cp*ray.y+sp*ray.z,-sp*ray.y+cp*ray.z);
    float safeZ=max(ray.z,0.20);
    vec2 projected=vec2((ray.x/safeZ)/aspect,-(ray.y/safeZ));
    outColor=sampleMirror(projected+vec2(0.5));
}
