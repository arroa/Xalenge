/**
 * 📧 SERVICIO DE EMAIL - XALENGE
 */

import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import { isTestMode } from "../config";

export class EmailService {
  private sesClient: SESClient | null = null;
  private fromEmail: string;
  private fromName: string;
  private testModeRedirectEmail: string | null = null;

  constructor() {
    this.fromEmail = process.env.EMAIL_FROM || "noreply@xalenge.com";
    this.fromName = process.env.EMAIL_FROM_NAME || "Xalenge";
    
    // En modo test, redirigir todos los emails al SUPERADMIN_EMAIL
    if (isTestMode && process.env.SUPERADMIN_EMAIL) {
      this.testModeRedirectEmail = process.env.SUPERADMIN_EMAIL.toLowerCase();
    }

    if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
      this.sesClient = new SESClient({
        region: process.env.AWS_REGION || "us-east-1",
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        },
      });
    }
  }

  /**
   * Obtiene el email de destino, redirigiendo al SUPERADMIN_EMAIL en modo test
   */
  private getDestinationEmail(originalEmail: string | string[]): string[] {
    if (this.testModeRedirectEmail) {
      const emails = Array.isArray(originalEmail) ? originalEmail : [originalEmail];
      console.log(`🧪 TEST MODE: Redirigiendo email(s) [${emails.join(", ")}] → ${this.testModeRedirectEmail}`);
      return [this.testModeRedirectEmail];
    }
    return Array.isArray(originalEmail) ? originalEmail : [originalEmail];
  }

  /**
   * Agrega información de test mode al HTML del email
   */
  private addTestModeInfo(html: string, originalEmails: string | string[]): string {
    if (!this.testModeRedirectEmail) return html;
    
    const emails = Array.isArray(originalEmails) ? originalEmails.join(", ") : originalEmails;
    const testModeBanner = `
      <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px;">
        <p style="margin: 0; color: #92400e; font-weight: bold;">🧪 MODO TEST ACTIVO</p>
        <p style="margin: 5px 0 0 0; color: #92400e; font-size: 14px;">
          Este email estaba dirigido originalmente a: <strong>${emails}</strong>
        </p>
        <p style="margin: 5px 0 0 0; color: #92400e; font-size: 14px;">
          En producción, este email sería enviado al destinatario original.
        </p>
      </div>
    `;
    
    // Insertar el banner después del h2 o al inicio del contenido
    return html.replace(
      /(<h2[^>]*>.*?<\/h2>)/,
      `$1${testModeBanner}`
    );
  }

  /**
   * Envía OTP para autenticación
   */
  async sendOTP(email: string, otp: string): Promise<{ success: boolean; message: string }> {
    try {
      if (!this.sesClient) {
        console.error("❌ SES Client no inicializado. Verifica AWS_ACCESS_KEY_ID y AWS_SECRET_ACCESS_KEY");
        return {
          success: false,
          message: "Servicio de email no configurado",
        };
      }

      const destinationEmail = this.getDestinationEmail(email);
      const originalEmail = email;
      
      console.log(`📧 Intentando enviar OTP a: ${originalEmail}`);
      if (this.testModeRedirectEmail) {
        console.log(`🧪 TEST MODE: Redirigido a: ${destinationEmail[0]}`);
      }
      console.log(`📧 Desde: ${this.fromEmail}`);
      console.log(`📧 Región: ${process.env.AWS_REGION || "us-east-1"}`);

      const htmlContent = this.addTestModeInfo(
        this.generateOTPEmailHTML(otp),
        originalEmail
      );

      const command = new SendEmailCommand({
        Source: `${this.fromName} <${this.fromEmail}>`,
        Destination: {
          ToAddresses: destinationEmail,
        },
        Message: {
          Subject: {
            Data: this.testModeRedirectEmail 
              ? `[TEST] Tu clave de acceso - Xalenge (Original: ${originalEmail})`
              : "Tu clave de acceso - Xalenge",
            Charset: "UTF-8",
          },
          Body: {
            Html: {
              Data: htmlContent,
              Charset: "UTF-8",
            },
          },
        },
      });

      const result = await this.sesClient.send(command);
      console.log("✅ Email enviado exitosamente. MessageId:", result.MessageId);
      console.log("✅ OTP generado:", otp);
      
      return {
        success: true,
        message: "OTP enviado exitosamente",
      };
    } catch (error: any) {
      console.error("❌ Error enviando OTP:");
      console.error("   Tipo:", error.name);
      console.error("   Mensaje:", error.message);
      if (error.$metadata) {
        console.error("   Status Code:", error.$metadata.httpStatusCode);
        console.error("   Request ID:", error.$metadata.requestId);
      }
      
      // Mensajes más específicos según el error
      let errorMessage = "Error al enviar el email";
      if (error.name === "MessageRejected") {
        errorMessage = "El email fue rechazado. Verifica que el email de destino esté verificado en AWS SES (modo sandbox)";
      } else if (error.name === "InvalidParameterValue") {
        errorMessage = "Email FROM no verificado en AWS SES";
      } else if (error.message?.includes("credentials")) {
        errorMessage = "Credenciales de AWS inválidas";
      }
      
      return {
        success: false,
        message: errorMessage,
      };
    }
  }

  /**
   * Envía email de invitación a TeamMember
   */
  async sendInvitation(
    email: string,
    nombre: string,
    xalengeNombre: string,
    invitacionUrl: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      if (!this.sesClient) {
        return {
          success: false,
          message: "Servicio de email no configurado",
        };
      }

      const destinationEmail = this.getDestinationEmail(email);
      const originalEmail = email;
      
      const htmlContent = this.addTestModeInfo(
        this.generateInvitationEmailHTML(nombre, xalengeNombre, invitacionUrl),
        originalEmail
      );

      const command = new SendEmailCommand({
        Source: `${this.fromName} <${this.fromEmail}>`,
        Destination: {
          ToAddresses: destinationEmail,
        },
        Message: {
          Subject: {
            Data: this.testModeRedirectEmail
              ? `[TEST] Invitación a ${xalengeNombre} - Xalenge (Original: ${originalEmail})`
              : `Invitación a ${xalengeNombre} - Xalenge`,
            Charset: "UTF-8",
          },
          Body: {
            Html: {
              Data: htmlContent,
              Charset: "UTF-8",
            },
          },
        },
      });

      await this.sesClient.send(command);
      return {
        success: true,
        message: "Invitación enviada exitosamente",
      };
    } catch (error) {
      console.error("❌ Error enviando invitación:", error);
      return {
        success: false,
        message: "Error al enviar la invitación",
      };
    }
  }

  /**
   * Notifica a TeamAdmins sobre nuevo destaque propuesto
   */
  async notifyDestaquePropuesto(
    teamAdminEmails: string[],
    destacadoPor: string,
    destacadoA: string,
    xalengeNombre: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      if (!this.sesClient || teamAdminEmails.length === 0) {
        return {
          success: false,
          message: "No hay destinatarios o servicio no configurado",
        };
      }

      const destinationEmails = this.getDestinationEmail(teamAdminEmails);
      const originalEmails = teamAdminEmails;
      
      const htmlContent = this.addTestModeInfo(
        this.generateDestaquePropuestoHTML(
          destacadoPor,
          destacadoA,
          xalengeNombre
        ),
        originalEmails
      );

      const command = new SendEmailCommand({
        Source: `${this.fromName} <${this.fromEmail}>`,
        Destination: {
          ToAddresses: destinationEmails,
        },
        Message: {
          Subject: {
            Data: this.testModeRedirectEmail
              ? `[TEST] Nuevo destaque propuesto en ${xalengeNombre} (Original: ${originalEmails.join(", ")})`
              : `Nuevo destaque propuesto en ${xalengeNombre}`,
            Charset: "UTF-8",
          },
          Body: {
            Html: {
              Data: htmlContent,
              Charset: "UTF-8",
            },
          },
        },
      });

      await this.sesClient.send(command);
      return {
        success: true,
        message: "Notificación enviada",
      };
    } catch (error) {
      console.error("❌ Error notificando destaque propuesto:", error);
      return {
        success: false,
        message: "Error al enviar notificación",
      };
    }
  }

  /**
   * Notifica aprobación de destaque
   */
  async notifyDestaqueAprobado(
    teamMemberEmail: string,
    supervisorEmail: string,
    destacadoPor: string,
    destacadoA: string,
    xalengeNombre: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      if (!this.sesClient) {
        return {
          success: false,
          message: "Servicio de email no configurado",
        };
      }

      const originalEmails = [teamMemberEmail];
      if (supervisorEmail) {
        originalEmails.push(supervisorEmail);
      }
      const destinationEmails = this.getDestinationEmail(originalEmails);

      const htmlContent = this.addTestModeInfo(
        this.generateDestaqueAprobadoHTML(
          destacadoPor,
          destacadoA,
          xalengeNombre
        ),
        originalEmails
      );

      const command = new SendEmailCommand({
        Source: `${this.fromName} <${this.fromEmail}>`,
        Destination: {
          ToAddresses: destinationEmails,
        },
        Message: {
          Subject: {
            Data: this.testModeRedirectEmail
              ? `[TEST] ¡Tu destaque ha sido aprobado! - ${xalengeNombre} (Original: ${originalEmails.join(", ")})`
              : `¡Tu destaque ha sido aprobado! - ${xalengeNombre}`,
            Charset: "UTF-8",
          },
          Body: {
            Html: {
              Data: htmlContent,
              Charset: "UTF-8",
            },
          },
        },
      });

      await this.sesClient.send(command);
      return {
        success: true,
        message: "Notificación enviada",
      };
    } catch (error) {
      console.error("❌ Error notificando destaque aprobado:", error);
      return {
        success: false,
        message: "Error al enviar notificación",
      };
    }
  }

  /**
   * Notifica moderación de destaque
   */
  async notifyDestaqueModerado(
    teamMemberEmail: string,
    motivo: string,
    xalengeNombre: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      if (!this.sesClient) {
        return {
          success: false,
          message: "Servicio de email no configurado",
        };
      }

      const destinationEmail = this.getDestinationEmail(teamMemberEmail);
      const originalEmail = teamMemberEmail;
      
      const htmlContent = this.addTestModeInfo(
        this.generateDestaqueModeradoHTML(motivo, xalengeNombre),
        originalEmail
      );

      const command = new SendEmailCommand({
        Source: `${this.fromName} <${this.fromEmail}>`,
        Destination: {
          ToAddresses: destinationEmail,
        },
        Message: {
          Subject: {
            Data: this.testModeRedirectEmail
              ? `[TEST] Tu destaque requiere edición - ${xalengeNombre} (Original: ${originalEmail})`
              : `Tu destaque requiere edición - ${xalengeNombre}`,
            Charset: "UTF-8",
          },
          Body: {
            Html: {
              Data: htmlContent,
              Charset: "UTF-8",
            },
          },
        },
      });

      await this.sesClient.send(command);
      return {
        success: true,
        message: "Notificación enviada",
      };
    } catch (error) {
      console.error("❌ Error notificando destaque moderado:", error);
      return {
        success: false,
        message: "Error al enviar notificación",
      };
    }
  }

  // Generadores de HTML

  private generateOTPEmailHTML(otp: string): string {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #2563eb; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px;">
          Clave de Acceso - Xalenge
        </h2>
        
        <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center;">
          <p style="color: #6b7280; margin-bottom: 10px;">Tu clave de acceso es:</p>
          <h1 style="color: #2563eb; font-size: 32px; letter-spacing: 8px; margin: 20px 0;">${otp}</h1>
          <p style="color: #ef4444; font-size: 14px; margin-top: 10px;">⏰ Esta clave expira en 5 minutos</p>
        </div>
        
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 14px;">
          <p>Si no solicitaste esta clave, ignora este email.</p>
        </div>
      </div>
    `;
  }

  private generateInvitationEmailHTML(
    nombre: string,
    xalengeNombre: string,
    invitacionUrl: string
  ): string {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #2563eb; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px;">
          ¡Has sido invitado a Xalenge!
        </h2>
        
        <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p>Hola <strong>${nombre}</strong>,</p>
          <p>Has sido invitado a participar en el Xalenge: <strong>${xalengeNombre}</strong></p>
          <p>Para comenzar, ingresa a la plataforma con tu email y solicita tu clave de acceso.</p>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${invitacionUrl}" style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
            Acceder a Xalenge
          </a>
        </div>
        
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 14px;">
          <p>Este email fue enviado porque fuiste invitado a participar en Xalenge.</p>
        </div>
      </div>
    `;
  }

  private generateDestaquePropuestoHTML(
    destacadoPor: string,
    destacadoA: string,
    xalengeNombre: string
  ): string {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #2563eb; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px;">
          Nuevo Destaque Propuesto
        </h2>
        
        <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p><strong>Xalenge:</strong> ${xalengeNombre}</p>
          <p><strong>Destacado por:</strong> ${destacadoPor}</p>
          <p><strong>Destacado a:</strong> ${destacadoA}</p>
        </div>
        
        <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 0; color: #92400e;">⚠️ Tienes un nuevo destaque pendiente de revisión. Ingresa a la plataforma para aprobarlo, moderarlo o anularlo.</p>
        </div>
      </div>
    `;
  }

  private generateDestaqueAprobadoHTML(
    destacadoPor: string,
    destacadoA: string,
    xalengeNombre: string
  ): string {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #10b981; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px;">
          ¡Destaque Aprobado! 🎉
        </h2>
        
        <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p>Tu destaque ha sido aprobado:</p>
          <p><strong>Destacaste a:</strong> ${destacadoA}</p>
          <p><strong>En:</strong> ${xalengeNombre}</p>
        </div>
        
        <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p><strong>Destacado por:</strong> ${destacadoPor}</p>
        </div>
      </div>
    `;
  }

  private generateDestaqueModeradoHTML(motivo: string, xalengeNombre: string): string {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #f59e0b; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px;">
          Destaque Requiere Edición
        </h2>
        
        <div style="background: #fffbeb; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p>Tu destaque en <strong>${xalengeNombre}</strong> requiere algunas ediciones antes de ser aprobado.</p>
        </div>
        
        <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #374151;">Motivo:</h3>
          <p style="white-space: pre-wrap; line-height: 1.6;">${motivo}</p>
        </div>
        
        <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 0; color: #92400e;">Por favor, ingresa a la plataforma para editar tu destaque según las indicaciones.</p>
        </div>
      </div>
    `;
  }
}

