param(
  [Parameter(Mandatory=$true)]
  [ValidateSet('save','read','delete')]
  [string]$Action
)
$ErrorActionPreference = 'Stop'

# Uses native Windows Credential Manager APIs. No external PowerShell modules.
# 'read' writes its secret ONLY to stdout for the local Node backend to capture.
Add-Type -TypeDefinition @'
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;
using System.Security;

public static class QAPortalCredential {
    private const int Generic = 1;
    private const int LocalMachine = 2;
    private const string Target = "QA-Portal/GitHub-Actions-ReadOnly";

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct Credential {
        public int Flags;
        public int Type;
        [MarshalAs(UnmanagedType.LPWStr)] public string TargetName;
        [MarshalAs(UnmanagedType.LPWStr)] public string Comment;
        public long LastWritten;
        public int CredentialBlobSize;
        public IntPtr CredentialBlob;
        public int Persist;
        public int AttributeCount;
        public IntPtr Attributes;
        [MarshalAs(UnmanagedType.LPWStr)] public string TargetAlias;
        [MarshalAs(UnmanagedType.LPWStr)] public string UserName;
    }

    [DllImport("Advapi32.dll", EntryPoint="CredWriteW", CharSet=CharSet.Unicode, SetLastError=true)]
    private static extern bool CredWrite(ref Credential credential, int flags);

    [DllImport("Advapi32.dll", EntryPoint="CredReadW", CharSet=CharSet.Unicode, SetLastError=true)]
    private static extern bool CredRead(string target, int type, int flags, out IntPtr credential);

    [DllImport("Advapi32.dll", EntryPoint="CredDeleteW", CharSet=CharSet.Unicode, SetLastError=true)]
    private static extern bool CredDelete(string target, int type, int flags);

    [DllImport("Advapi32.dll", EntryPoint="CredFree")]
    private static extern void CredFree(IntPtr pointer);

    public static void Save(SecureString secret) {
        if (secret == null || secret.Length == 0) throw new ArgumentException("Token cannot be empty");
        var ptr = Marshal.SecureStringToGlobalAllocUnicode(secret);
        try {
            var bytes = checked(secret.Length * 2);
            if (bytes > 2560) throw new ArgumentException("Token exceeds Windows Credential Manager size limit");
            var credential = new Credential {
                Type = Generic,
                TargetName = Target,
                UserName = Environment.UserName,
                Persist = LocalMachine,
                CredentialBlob = ptr,
                CredentialBlobSize = bytes
            };
            if (!CredWrite(ref credential, 0))
                throw new Win32Exception(Marshal.GetLastWin32Error(), "Credential Manager save failed");
        }
        finally { Marshal.ZeroFreeGlobalAllocUnicode(ptr); }
    }

    public static string Read() {
        IntPtr ptr;
        if (!CredRead(Target, Generic, 0, out ptr)) {
            int error = Marshal.GetLastWin32Error();
            if (error == 1168) return null; // Not found; anonymous public repo access remains available.
            throw new Win32Exception(error, "Credential Manager read failed");
        }
        try {
            var c = (Credential)Marshal.PtrToStructure(ptr, typeof(Credential));
            if (c.CredentialBlob == IntPtr.Zero || c.CredentialBlobSize == 0) return null;
            if (c.CredentialBlobSize % 2 != 0) throw new InvalidOperationException("Invalid token blob encoding");
            return Marshal.PtrToStringUni(c.CredentialBlob, c.CredentialBlobSize / 2);
        }
        finally { CredFree(ptr); }
    }

    public static bool Delete() {
        if (CredDelete(Target, Generic, 0)) return true;
        int error = Marshal.GetLastWin32Error();
        if (error == 1168) return false;
        throw new Win32Exception(error, "Credential Manager delete failed");
    }
}
'@

switch ($Action) {
  'save' {
    $secret = Read-Host 'GitHub Actions Read-only Token' -AsSecureString
    try {
      [QAPortalCredential]::Save($secret)
      Write-Host 'GitHub token saved in Windows Credential Manager.'
    }
    finally { if ($null -ne $secret) { $secret.Dispose() } }
  }
  'read' {
    $token = [QAPortalCredential]::Read()
    if ($null -ne $token) { [Console]::Out.Write($token) }
    $token = $null
  }
  'delete' {
    [void][QAPortalCredential]::Delete()
    Write-Host 'QA Portal GitHub credential cleared (if present).'
  }
}
