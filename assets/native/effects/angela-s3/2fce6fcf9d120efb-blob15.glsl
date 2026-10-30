#ifdef VERTEX
#version 300 es

#define HLSLCC_ENABLE_UNIFORM_BUFFERS 1
#if HLSLCC_ENABLE_UNIFORM_BUFFERS
#define UNITY_UNIFORM
#else
#define UNITY_UNIFORM uniform
#endif
#define UNITY_SUPPORTS_UNIFORM_LOCATION 1
#if UNITY_SUPPORTS_UNIFORM_LOCATION
#define UNITY_LOCATION(x) layout(location = x)
#define UNITY_BINDING(x) layout(binding = x, std140)
#else
#define UNITY_LOCATION(x)
#define UNITY_BINDING(x) layout(std140)
#endif
uniform 	vec4 _Time;
uniform 	vec4 hlslcc_mtx4x4unity_ObjectToWorld[4];
uniform 	vec4 hlslcc_mtx4x4unity_MatrixVP[4];
uniform 	mediump vec4 _VisualClarity;
uniform 	mediump float _TriggerLevelOffset;
uniform 	mediump vec4 _MainTex_ST;
uniform 	mediump vec4 _UVTime;
in highp vec4 in_POSITION0;
in highp vec4 in_TEXCOORD0;
in mediump vec4 in_COLOR0;
out highp vec2 vs_TEXCOORD0;
out mediump vec4 vs_TEXCOORD1;
vec4 u_xlat0;
vec4 u_xlat1;
mediump float u_xlat16_2;
vec2 u_xlat6;
void main()
{
    u_xlat0 = in_POSITION0.yyyy * hlslcc_mtx4x4unity_ObjectToWorld[1];
    u_xlat0 = hlslcc_mtx4x4unity_ObjectToWorld[0] * in_POSITION0.xxxx + u_xlat0;
    u_xlat0 = hlslcc_mtx4x4unity_ObjectToWorld[2] * in_POSITION0.zzzz + u_xlat0;
    u_xlat0 = u_xlat0 + hlslcc_mtx4x4unity_ObjectToWorld[3];
    u_xlat1 = u_xlat0.yyyy * hlslcc_mtx4x4unity_MatrixVP[1];
    u_xlat1 = hlslcc_mtx4x4unity_MatrixVP[0] * u_xlat0.xxxx + u_xlat1;
    u_xlat1 = hlslcc_mtx4x4unity_MatrixVP[2] * u_xlat0.zzzz + u_xlat1;
    u_xlat0 = hlslcc_mtx4x4unity_MatrixVP[3] * u_xlat0.wwww + u_xlat1;
    u_xlat16_2 = _VisualClarity.w + _TriggerLevelOffset;
    gl_Position.z = u_xlat16_2 * -0.0399999991 + u_xlat0.z;
    gl_Position.xyw = u_xlat0.xyw;
    u_xlat0.xy = _Time.xx * _UVTime.xy;
    u_xlat0.xy = u_xlat0.xy * vec2(0.00999999978, 0.00999999978);
    u_xlat0.xy = fract(u_xlat0.xy);
    u_xlat6.xy = in_TEXCOORD0.xy * _MainTex_ST.xy + _MainTex_ST.zw;
    vs_TEXCOORD0.xy = u_xlat0.xy * vec2(100.0, 100.0) + u_xlat6.xy;
    vs_TEXCOORD1 = in_COLOR0;
    return;
}

#endif
#ifdef FRAGMENT
#version 300 es

precision highp float;
precision highp int;
#define HLSLCC_ENABLE_UNIFORM_BUFFERS 1
#if HLSLCC_ENABLE_UNIFORM_BUFFERS
#define UNITY_UNIFORM
#else
#define UNITY_UNIFORM uniform
#endif
#define UNITY_SUPPORTS_UNIFORM_LOCATION 1
#if UNITY_SUPPORTS_UNIFORM_LOCATION
#define UNITY_LOCATION(x) layout(location = x)
#define UNITY_BINDING(x) layout(binding = x, std140)
#else
#define UNITY_LOCATION(x)
#define UNITY_BINDING(x) layout(std140)
#endif
uniform 	mediump vec4 g_ExposureScale;
uniform 	mediump vec4 _VisualClarity;
uniform 	mediump float _AGE_AlphaFade;
uniform 	mediump float _CutOff;
uniform 	mediump float _FadeFactor;
uniform 	mediump vec4 _TintColor;
uniform 	mediump float _TintColorMultiplier;
uniform 	mediump float _Saturation;
UNITY_LOCATION(0) uniform mediump sampler2D _MainTex;
in highp vec2 vs_TEXCOORD0;
in mediump vec4 vs_TEXCOORD1;
layout(location = 0) out mediump vec4 SV_Target0;
mediump vec4 u_xlat16_0;
bool u_xlatb0;
mediump vec4 u_xlat16_1;
bool u_xlatb1;
mediump vec4 u_xlat16_2;
mediump vec3 u_xlat16_3;
mediump float u_xlat16_14;
mediump float u_xlat16_15;
void main()
{
    u_xlat16_0 = texture(_MainTex, vs_TEXCOORD0.xy);
    u_xlatb1 = u_xlat16_0.w<_CutOff;
    if(u_xlatb1){discard;}
    u_xlat16_1 = _TintColor * vec4(_TintColorMultiplier);
    u_xlat16_1 = u_xlat16_1 * vs_TEXCOORD1;
    u_xlat16_2 = u_xlat16_0 * u_xlat16_1;
    u_xlat16_3.x = u_xlat16_2.y + u_xlat16_2.x;
    u_xlat16_3.x = u_xlat16_0.z * u_xlat16_1.z + u_xlat16_3.x;
    u_xlat16_3.xyz = (-u_xlat16_3.xxx) * vec3(0.333333343, 0.333333343, 0.333333343) + u_xlat16_2.xyz;
    u_xlat16_3.xyz = clamp(u_xlat16_3.xyz, 0.0, 1.0);
    u_xlat16_2.xyz = (-u_xlat16_3.xyz) * (-vec3(vec3(_Saturation, _Saturation, _Saturation))) + u_xlat16_2.xyz;
    u_xlat16_2.xyz = max(u_xlat16_2.xyz, vec3(0.0, 0.0, 0.0));
    u_xlat16_14 = u_xlat16_2.w * _FadeFactor;
    u_xlat16_14 = clamp(u_xlat16_14, 0.0, 1.0);
    u_xlat16_14 = u_xlat16_14 * _VisualClarity.z;
    u_xlat16_14 = clamp(u_xlat16_14, 0.0, 1.0);
    u_xlat16_2.xyz = u_xlat16_2.xyz * _VisualClarity.xxx;
    u_xlat16_2.xyz = clamp(u_xlat16_2.xyz, 0.0, 1.0);
    u_xlat16_3.x = u_xlat16_2.y + u_xlat16_2.x;
    u_xlat16_3.x = u_xlat16_2.z + u_xlat16_3.x;
    u_xlat16_3.xyz = (-u_xlat16_3.xxx) * vec3(0.333333343, 0.333333343, 0.333333343) + u_xlat16_2.xyz;
    u_xlat16_3.xyz = max(u_xlat16_3.xyz, vec3(0.0, 0.0, 0.0));
    u_xlat16_15 = (-_VisualClarity.y) + 1.0;
    u_xlat16_2.xyz = (-u_xlat16_3.xyz) * vec3(u_xlat16_15) + u_xlat16_2.xyz;
    u_xlat16_3.xyz = u_xlat16_2.xyz * vec3(0.305306017, 0.305306017, 0.305306017) + vec3(0.682171106, 0.682171106, 0.682171106);
    u_xlat16_3.xyz = u_xlat16_2.xyz * u_xlat16_3.xyz + vec3(0.0125228781, 0.0125228781, 0.0125228781);
    u_xlat16_2.xyz = u_xlat16_2.xyz * u_xlat16_3.xyz;
    u_xlat16_3.xyz = u_xlat16_2.xyz * vec3(0.5, 0.5, 0.5);
    u_xlatb0 = 1.0>=g_ExposureScale.w;
    SV_Target0.xyz = (bool(u_xlatb0)) ? u_xlat16_2.xyz : u_xlat16_3.xyz;
    u_xlat16_2.x = (-_AGE_AlphaFade) + 1.0;
    SV_Target0.w = u_xlat16_2.x * u_xlat16_14;
    return;
}

#endif
