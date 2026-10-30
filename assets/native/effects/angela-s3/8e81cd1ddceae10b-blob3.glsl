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
uniform 	vec3 _WorldSpaceCameraPos;
uniform 	vec4 hlslcc_mtx4x4unity_ObjectToWorld[4];
uniform 	vec4 hlslcc_mtx4x4unity_MatrixVP[4];
uniform 	int _SpecializedTAAMode;
uniform 	vec4 _InvSceneSize;
uniform 	vec4 _FogOfWarParam;
uniform 	mediump vec4 _FogOfWarColor;
uniform 	mediump float _FogOfWarAlphaMultiplier;
uniform 	vec4 hlslcc_mtx4x4g_NonJitteredViewProjMat[4];
uniform 	vec4 _MainTex1_ST;
uniform 	vec4 _MainTex2_ST;
uniform 	float _ScrollX;
uniform 	float _ScrollY;
uniform 	float _Scroll2X;
uniform 	float _Scroll2Y;
uniform 	float _MMultiplier;
uniform 	vec4 _Color;
uniform 	mediump vec4 _VisualClarity;
uniform 	mediump float _TriggerLevelOffset;
in highp vec4 in_POSITION0;
in highp vec4 in_TEXCOORD0;
in mediump vec4 in_COLOR0;
out highp vec4 vs_TEXCOORD0;
out mediump vec4 vs_TEXCOORD1;
out mediump vec3 vs_TEXCOORD2;
vec4 u_xlat0;
bool u_xlatb0;
vec4 u_xlat1;
vec4 u_xlat2;
vec4 u_xlat3;
mediump float u_xlat16_4;
vec3 u_xlat5;
mediump float u_xlat16_9;
void main()
{
    u_xlatb0 = 0<_SpecializedTAAMode;
    u_xlat1 = in_POSITION0.yyyy * hlslcc_mtx4x4unity_ObjectToWorld[1];
    u_xlat1 = hlslcc_mtx4x4unity_ObjectToWorld[0] * in_POSITION0.xxxx + u_xlat1;
    u_xlat1 = hlslcc_mtx4x4unity_ObjectToWorld[2] * in_POSITION0.zzzz + u_xlat1;
    u_xlat2 = u_xlat1 + hlslcc_mtx4x4unity_ObjectToWorld[3];
    u_xlat0.yzw = hlslcc_mtx4x4unity_ObjectToWorld[3].xyz * in_POSITION0.www + u_xlat1.xyz;
    u_xlat1 = u_xlat2.yyyy * hlslcc_mtx4x4unity_MatrixVP[1];
    u_xlat1 = hlslcc_mtx4x4unity_MatrixVP[0] * u_xlat2.xxxx + u_xlat1;
    u_xlat1 = hlslcc_mtx4x4unity_MatrixVP[2] * u_xlat2.zzzz + u_xlat1;
    u_xlat1 = hlslcc_mtx4x4unity_MatrixVP[3] * u_xlat2.wwww + u_xlat1;
    u_xlat3 = u_xlat2.yyyy * hlslcc_mtx4x4g_NonJitteredViewProjMat[1];
    u_xlat3 = hlslcc_mtx4x4g_NonJitteredViewProjMat[0] * u_xlat2.xxxx + u_xlat3;
    u_xlat3 = hlslcc_mtx4x4g_NonJitteredViewProjMat[2] * u_xlat2.zzzz + u_xlat3;
    u_xlat2 = hlslcc_mtx4x4g_NonJitteredViewProjMat[3] * u_xlat2.wwww + u_xlat3;
    u_xlat1 = (bool(u_xlatb0)) ? u_xlat2 : u_xlat1;
    u_xlat16_4 = _VisualClarity.w + _TriggerLevelOffset;
    gl_Position.z = u_xlat16_4 * -0.0399999991 + u_xlat1.z;
    gl_Position.xyw = u_xlat1.xyw;
    u_xlat1.xy = in_TEXCOORD0.xy * _MainTex1_ST.xy + _MainTex1_ST.zw;
    u_xlat2 = _Time.xxxx * vec4(_ScrollX, _ScrollY, _Scroll2X, _Scroll2Y);
    u_xlat2 = fract(u_xlat2);
    vs_TEXCOORD0.xy = u_xlat1.xy + u_xlat2.xy;
    u_xlat1.xy = in_TEXCOORD0.xy * _MainTex2_ST.xy + _MainTex2_ST.zw;
    vs_TEXCOORD0.zw = u_xlat2.zw + u_xlat1.xy;
    u_xlat1 = vec4(_MMultiplier) * _Color;
    u_xlat1 = u_xlat1 * in_COLOR0;
    vs_TEXCOORD1 = u_xlat1;
    u_xlat1.xyz = (-u_xlat0.yzw) + _WorldSpaceCameraPos.xyz;
    u_xlat0.x = dot(u_xlat1.xyz, u_xlat1.xyz);
    u_xlat0.x = sqrt(u_xlat0.x);
    u_xlat0.xz = u_xlat0.xz + (-_FogOfWarParam.xz);
    u_xlat5.xz = u_xlat0.yw + (-_InvSceneSize.zw);
    u_xlat5.xz = u_xlat5.xz * _InvSceneSize.xy + vec2(0.5, 0.5);
    vs_TEXCOORD2.xy = u_xlat5.xz;
    u_xlat0.xy = u_xlat0.xz / _FogOfWarParam.yw;
    u_xlat0.xy = clamp(u_xlat0.xy, 0.0, 1.0);
    u_xlat16_4 = u_xlat0.y + u_xlat0.x;
    u_xlat16_4 = min(u_xlat16_4, 1.0);
    u_xlat16_9 = _FogOfWarColor.w * _FogOfWarAlphaMultiplier;
    u_xlat16_9 = clamp(u_xlat16_9, 0.0, 1.0);
    vs_TEXCOORD2.z = u_xlat16_9 * u_xlat16_4;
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
uniform 	mediump vec4 _FogOfWarColor;
uniform 	mediump float _FogOfWarAlphaMultiplier;
uniform 	mediump vec4 _FogOfWarSceneColor;
uniform 	mediump vec4 g_ExposureScale;
uniform 	vec4 _UVXX;
uniform 	mediump vec4 hlslcc_mtx4x4g_ColorMatrix[4];
uniform 	mediump vec4 _VisualClarity;
uniform 	mediump float _AGE_AlphaFade;
uniform 	mediump float _Saturation;
UNITY_LOCATION(0) uniform mediump sampler2D _MainTex1;
UNITY_LOCATION(1) uniform mediump sampler2D _MainTex2;
UNITY_LOCATION(2) uniform mediump sampler2D _FogOfWar;
in highp vec4 vs_TEXCOORD0;
in mediump vec4 vs_TEXCOORD1;
in mediump vec3 vs_TEXCOORD2;
layout(location = 0) out mediump vec4 SV_Target0;
mediump vec4 u_xlat16_0;
vec2 u_xlat1;
mediump vec4 u_xlat16_1;
mediump vec3 u_xlat16_2;
mediump vec3 u_xlat16_3;
mediump float u_xlat16_4;
bool u_xlatb4;
mediump vec3 u_xlat16_5;
mediump float u_xlat16_20;
mediump float u_xlat16_21;
void main()
{
    u_xlat16_0 = texture(_MainTex1, vs_TEXCOORD0.xy);
    u_xlat1.xy = u_xlat16_0.xx * _UVXX.xx + vs_TEXCOORD0.zw;
    u_xlat16_1 = texture(_MainTex2, u_xlat1.xy);
    u_xlat16_0 = u_xlat16_0 * u_xlat16_1;
    u_xlat16_1 = u_xlat16_0 * vs_TEXCOORD1;
    u_xlat16_2.x = u_xlat16_1.y + u_xlat16_1.x;
    u_xlat16_2.x = u_xlat16_0.z * vs_TEXCOORD1.z + u_xlat16_2.x;
    u_xlat16_2.xyz = (-u_xlat16_2.xxx) * vec3(0.333333343, 0.333333343, 0.333333343) + u_xlat16_1.xyz;
    u_xlat16_2.xyz = clamp(u_xlat16_2.xyz, 0.0, 1.0);
    u_xlat16_2.xyz = (-u_xlat16_2.xyz) * (-vec3(vec3(_Saturation, _Saturation, _Saturation))) + u_xlat16_1.xyz;
    u_xlat16_20 = u_xlat16_1.w * _VisualClarity.z;
    u_xlat16_20 = clamp(u_xlat16_20, 0.0, 1.0);
    u_xlat16_3.xyz = u_xlat16_2.xyz * _FogOfWarSceneColor.xyz + (-u_xlat16_2.xyz);
    u_xlat16_21 = _FogOfWarColor.w * _FogOfWarAlphaMultiplier;
    u_xlat16_21 = clamp(u_xlat16_21, 0.0, 1.0);
    u_xlat16_4 = texture(_FogOfWar, vs_TEXCOORD2.xy).y;
    u_xlat16_21 = u_xlat16_21 * u_xlat16_4;
    u_xlat16_5.x = u_xlat16_4 * vs_TEXCOORD2.z;
    u_xlat16_2.xyz = vec3(u_xlat16_21) * u_xlat16_3.xyz + u_xlat16_2.xyz;
    u_xlat16_3.xyz = (-u_xlat16_2.xyz) + _FogOfWarColor.xyz;
    u_xlat16_2.xyz = u_xlat16_5.xxx * u_xlat16_3.xyz + u_xlat16_2.xyz;
    u_xlat16_2.xyz = u_xlat16_2.xyz * _VisualClarity.xxx;
    u_xlat16_2.xyz = clamp(u_xlat16_2.xyz, 0.0, 1.0);
    u_xlat16_3.x = u_xlat16_2.y + u_xlat16_2.x;
    u_xlat16_3.x = u_xlat16_2.z + u_xlat16_3.x;
    u_xlat16_3.xyz = (-u_xlat16_3.xxx) * vec3(0.333333343, 0.333333343, 0.333333343) + u_xlat16_2.xyz;
    u_xlat16_3.xyz = max(u_xlat16_3.xyz, vec3(0.0, 0.0, 0.0));
    u_xlat16_21 = (-_VisualClarity.y) + 1.0;
    u_xlat16_2.xyz = (-u_xlat16_3.xyz) * vec3(u_xlat16_21) + u_xlat16_2.xyz;
    u_xlat16_3.xyz = u_xlat16_2.xyz * vec3(0.305306017, 0.305306017, 0.305306017) + vec3(0.682171106, 0.682171106, 0.682171106);
    u_xlat16_3.xyz = u_xlat16_2.xyz * u_xlat16_3.xyz + vec3(0.0125228781, 0.0125228781, 0.0125228781);
    u_xlat16_3.xyz = u_xlat16_2.xyz * u_xlat16_3.xyz;
    u_xlat16_5.xyz = u_xlat16_3.xyz * vec3(0.5, 0.5, 0.5);
    u_xlatb4 = 1.0>=g_ExposureScale.w;
    u_xlat16_3.xyz = (bool(u_xlatb4)) ? u_xlat16_3.xyz : u_xlat16_5.xyz;
    u_xlatb4 = 0.0<hlslcc_mtx4x4g_ColorMatrix[3].w;
    SV_Target0.xyz = (bool(u_xlatb4)) ? u_xlat16_3.xyz : u_xlat16_2.xyz;
    u_xlat16_2.x = (-_AGE_AlphaFade) + 1.0;
    SV_Target0.w = u_xlat16_2.x * u_xlat16_20;
    return;
}

#endif
