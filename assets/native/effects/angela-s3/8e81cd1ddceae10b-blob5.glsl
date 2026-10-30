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
uniform 	int _SpecializedTAAMode;
uniform 	vec4 hlslcc_mtx4x4g_PrevNonJitteredViewProjMat[4];
uniform 	vec4 hlslcc_mtx4x4g_NonJitteredViewProjMat[4];
uniform 	vec4 hlslcc_mtx4x4unity_MatrixPreviousM[4];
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
out highp vec4 vs_TEXCOORD2;
vec4 u_xlat0;
bool u_xlatb0;
vec4 u_xlat1;
vec4 u_xlat2;
vec4 u_xlat3;
mediump float u_xlat16_4;
void main()
{
    u_xlatb0 = 0<_SpecializedTAAMode;
    u_xlat1 = in_POSITION0.yyyy * hlslcc_mtx4x4unity_ObjectToWorld[1];
    u_xlat1 = hlslcc_mtx4x4unity_ObjectToWorld[0] * in_POSITION0.xxxx + u_xlat1;
    u_xlat1 = hlslcc_mtx4x4unity_ObjectToWorld[2] * in_POSITION0.zzzz + u_xlat1;
    u_xlat1 = u_xlat1 + hlslcc_mtx4x4unity_ObjectToWorld[3];
    u_xlat2 = u_xlat1.yyyy * hlslcc_mtx4x4unity_MatrixVP[1];
    u_xlat2 = hlslcc_mtx4x4unity_MatrixVP[0] * u_xlat1.xxxx + u_xlat2;
    u_xlat2 = hlslcc_mtx4x4unity_MatrixVP[2] * u_xlat1.zzzz + u_xlat2;
    u_xlat2 = hlslcc_mtx4x4unity_MatrixVP[3] * u_xlat1.wwww + u_xlat2;
    u_xlat3 = u_xlat1.yyyy * hlslcc_mtx4x4g_NonJitteredViewProjMat[1];
    u_xlat3 = hlslcc_mtx4x4g_NonJitteredViewProjMat[0] * u_xlat1.xxxx + u_xlat3;
    u_xlat3 = hlslcc_mtx4x4g_NonJitteredViewProjMat[2] * u_xlat1.zzzz + u_xlat3;
    u_xlat1 = hlslcc_mtx4x4g_NonJitteredViewProjMat[3] * u_xlat1.wwww + u_xlat3;
    u_xlat0 = (bool(u_xlatb0)) ? u_xlat1 : u_xlat2;
    u_xlat16_4 = _VisualClarity.w + _TriggerLevelOffset;
    gl_Position.z = u_xlat16_4 * -0.0399999991 + u_xlat0.z;
    gl_Position.xyw = u_xlat0.xyw;
    u_xlat0.xy = in_TEXCOORD0.xy * _MainTex1_ST.xy + _MainTex1_ST.zw;
    u_xlat1 = _Time.xxxx * vec4(_ScrollX, _ScrollY, _Scroll2X, _Scroll2Y);
    u_xlat1 = fract(u_xlat1);
    vs_TEXCOORD0.xy = u_xlat0.xy + u_xlat1.xy;
    u_xlat0.xy = in_TEXCOORD0.xy * _MainTex2_ST.xy + _MainTex2_ST.zw;
    vs_TEXCOORD0.zw = u_xlat1.zw + u_xlat0.xy;
    u_xlat0 = vec4(_MMultiplier) * _Color;
    u_xlat0 = u_xlat0 * in_COLOR0;
    vs_TEXCOORD1 = u_xlat0;
    u_xlat0.xyz = in_POSITION0.yyy * hlslcc_mtx4x4unity_MatrixPreviousM[1].xyz;
    u_xlat0.xyz = hlslcc_mtx4x4unity_MatrixPreviousM[0].xyz * in_POSITION0.xxx + u_xlat0.xyz;
    u_xlat0.xyz = hlslcc_mtx4x4unity_MatrixPreviousM[2].xyz * in_POSITION0.zzz + u_xlat0.xyz;
    u_xlat0.xyz = u_xlat0.xyz + hlslcc_mtx4x4unity_MatrixPreviousM[3].xyz;
    u_xlat1 = u_xlat0.yyyy * hlslcc_mtx4x4g_PrevNonJitteredViewProjMat[1];
    u_xlat1 = hlslcc_mtx4x4g_PrevNonJitteredViewProjMat[0] * u_xlat0.xxxx + u_xlat1;
    u_xlat0 = hlslcc_mtx4x4g_PrevNonJitteredViewProjMat[2] * u_xlat0.zzzz + u_xlat1;
    vs_TEXCOORD2 = u_xlat0 + hlslcc_mtx4x4g_PrevNonJitteredViewProjMat[3];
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
uniform 	int _SpecializedTAAMode;
uniform 	vec4 unity_MotionVectorsParams;
uniform 	vec2 g_CameraJitterOffset;
uniform 	vec4 g_ScreenParams;
in highp vec4 vs_TEXCOORD2;
layout(location = 0) out mediump vec2 SV_Target0;
vec2 u_xlat0;
bool u_xlatb0;
vec2 u_xlat1;
vec2 u_xlat2;
void main()
{
vec4 hlslcc_FragCoord = vec4(gl_FragCoord.xyz, 1.0/gl_FragCoord.w);
    u_xlatb0 = _SpecializedTAAMode==1;
    if(u_xlatb0){
        SV_Target0.xy = vec2(1.0, 1.0);
        return;
    }
    u_xlatb0 = _SpecializedTAAMode==2;
    if(u_xlatb0){
        SV_Target0.xy = vec2(2.0, 2.0);
        return;
    }
    u_xlatb0 = unity_MotionVectorsParams.y==0.0;
    u_xlat2.xy = hlslcc_FragCoord.xy * g_ScreenParams.zw + (-vec2(g_CameraJitterOffset.x, g_CameraJitterOffset.y));
    u_xlat1.xy = vs_TEXCOORD2.xy / vs_TEXCOORD2.ww;
    u_xlat1.xy = u_xlat1.xy * vec2(0.5, 0.5) + vec2(0.5, 0.5);
    u_xlat2.xy = u_xlat2.xy + (-u_xlat1.xy);
    u_xlat0.xy = (bool(u_xlatb0)) ? vec2(0.0, 0.0) : u_xlat2.xy;
    SV_Target0.xy = u_xlat0.xy;
    return;
}

#endif
